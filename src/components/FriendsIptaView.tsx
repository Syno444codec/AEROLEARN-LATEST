import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Building2,
  Check,
  Flag,
  Flame,
  GraduationCap,
  MessageCircle,
  Search,
  Send,
  ShieldAlert,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { MALAYSIAN_IPTA_UNIVERSITIES } from '../data/curriculum';
import {
  DirectMessage,
  FriendConnection,
  LeaderboardEntry,
  UserProfile,
} from '../types/aerolearn';
import { deriveAeroLearnId, maskStudentId, matchPeerSearch } from '../lib/privacy';
import { useFeedback } from '../lib/feedbackSystem';

export interface SafetyReportInput {
  targetUid: string;
  targetName: string;
  contextType: 'student_profile' | 'direct_message' | 'forum_post';
  reasonCategory: 'harassment' | 'spam' | 'impersonation' | 'misconduct';
  details: string;
  messageSnippet?: string;
}

interface ChatPeerContact {
  uid: string;
  fullName: string;
  title: string;
  university: string;
  specialty: string;
}

interface FriendsIptaViewProps {
  profile: UserProfile;
  peers: LeaderboardEntry[];
  connections: FriendConnection[];
  messages: DirectMessage[];
  blockedUids?: string[];
  initialTab?: 'same-ipta' | 'all-ipta' | 'friends' | 'requests' | 'chat' | 'blocked';
  onSendRequest: (peer: LeaderboardEntry, studyNote: string) => Promise<void>;
  onRespondRequest: (connectionId: string, decision: 'accepted' | 'declined') => Promise<void>;
  onUpdateStudyNote: (connectionId: string, note: string) => Promise<void>;
  onRemoveConnection: (connectionId: string) => Promise<void>;
  onSendDirectMessage: (recipient: { uid: string; fullName: string }, body: string) => Promise<void>;
  onBlockUser?: (uid: string, fullName: string) => void;
  onUnblockUser?: (uid: string) => void;
  onSubmitSafetyReport?: (report: SafetyReportInput) => Promise<void>;
  onOpenSettings: () => void;
}

export const FriendsIptaView: React.FC<FriendsIptaViewProps> = ({
  profile,
  peers,
  connections,
  messages,
  blockedUids = [],
  initialTab = 'same-ipta',
  onSendRequest,
  onRespondRequest,
  onUpdateStudyNote,
  onRemoveConnection,
  onSendDirectMessage,
  onBlockUser,
  onUnblockUser,
  onSubmitSafetyReport,
  onOpenSettings,
}) => {
  const { playSound } = useFeedback();
  const [tab, setTab] = useState<
    'same-ipta' | 'all-ipta' | 'friends' | 'requests' | 'chat' | 'blocked'
  >(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIptaFilter, setSelectedIptaFilter] = useState<string>('ALL');
  const [inviteTarget, setInviteTarget] = useState<LeaderboardEntry | null>(null);
  const [inviteNote, setInviteNote] = useState(
    'Hi coursemate! Let us revise aircraft systems together.'
  );
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Report Modal State
  const [reportTarget, setReportTarget] = useState<{
    uid: string;
    name: string;
    contextType: SafetyReportInput['contextType'];
    snippet?: string;
  } | null>(null);
  const [reportCategory, setReportCategory] =
    useState<SafetyReportInput['reasonCategory']>('harassment');
  const [reportDetails, setReportDetails] = useState('');
  const [safetyFeedback, setSafetyFeedback] = useState<string | null>(null);

  const blockedSet = useMemo(() => new Set(blockedUids), [blockedUids]);

  // Student-to-Student Direct Chat State
  const [selectedContact, setSelectedContact] = useState<ChatPeerContact | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const myInternalId = useMemo(() => deriveAeroLearnId(profile.uid), [profile.uid]);

  const otherPeers = useMemo(
    () => peers.filter((p) => p.uid !== profile.uid && !blockedSet.has(p.uid)),
    [peers, profile.uid, blockedSet]
  );

  const connectionByPeerUid = useMemo(() => {
    const map = new Map<string, FriendConnection>();
    for (const conn of connections) {
      const otherUid = conn.users.find((u) => u !== profile.uid);
      if (otherUid) map.set(otherUid, conn);
    }
    return map;
  }, [connections, profile.uid]);

  const acceptedConnections = useMemo(
    () =>
      connections.filter((c) => {
        if (c.status !== 'accepted') return false;
        const other = c.users.find((u) => u !== profile.uid);
        return !other || !blockedSet.has(other);
      }),
    [connections, profile.uid, blockedSet]
  );

  const incomingRequests = useMemo(
    () =>
      connections.filter(
        (c) =>
          c.status === 'pending' &&
          c.recipientId === profile.uid &&
          !blockedSet.has(c.requesterId)
      ),
    [connections, profile.uid, blockedSet]
  );

  const outgoingRequests = useMemo(
    () =>
      connections.filter(
        (c) =>
          c.status === 'pending' &&
          c.requesterId === profile.uid &&
          !blockedSet.has(c.recipientId)
      ),
    [connections, profile.uid, blockedSet]
  );

  const isSameUniversity = (uni?: string) => {
    if (!uni || !profile.university) return false;
    const myCode = profile.university.split('—')[0].trim().toLowerCase();
    const otherCode = uni.split('—')[0].trim().toLowerCase();
    return otherCode === myCode || uni === profile.university;
  };

  const isSameCourse = (course?: string) => {
    if (!course || !profile.course) return false;
    const normA = course.toLowerCase();
    const normB = profile.course.toLowerCase();
    return (
      normA === normB ||
      normA.includes(normB.split(' ')[0]) ||
      normB.includes(normA.split(' ')[0])
    );
  };

  const sameIptaPeers = useMemo(
    () => otherPeers.filter((p) => isSameUniversity(p.university)),
    [otherPeers, profile.university]
  );

  const myCampusCode = profile.university.split('—')[0].trim();

  const filteredDirectory = useMemo(() => {
    const base = tab === 'same-ipta' ? sameIptaPeers : otherPeers;
    const scopedCode = tab === 'same-ipta' ? myCampusCode : selectedIptaFilter;
    return base.filter((p) => {
      if (tab === 'all-ipta' && selectedIptaFilter !== 'ALL') {
        const peerCode = (p.university || '').split('—')[0].trim().toLowerCase();
        if (peerCode !== selectedIptaFilter.toLowerCase()) return false;
      }
      return matchPeerSearch(p, searchQuery, scopedCode);
    });
  }, [tab, sameIptaPeers, otherPeers, selectedIptaFilter, searchQuery, myCampusCode]);

  const chatRecipients = useMemo<ChatPeerContact[]>(() => {
    return acceptedConnections.map((c) => {
      const isReq = c.requesterId === profile.uid;
      return {
        uid: isReq ? c.recipientId : c.requesterId,
        fullName: isReq ? c.recipientName : c.requesterName,
        title: 'Connected Student',
        university: isReq ? c.recipientUniversity : c.requesterUniversity,
        specialty: isReq ? c.recipientCourse : c.requesterCourse,
      };
    });
  }, [acceptedConnections, profile.uid]);

  // Keep selected contact valid & strictly within connected student peers
  const safeSelectedContact = useMemo<ChatPeerContact | null>(() => {
    if (chatRecipients.length === 0) return null;
    if (
      selectedContact &&
      !blockedSet.has(selectedContact.uid) &&
      chatRecipients.some((c) => c.uid === selectedContact.uid)
    ) {
      return selectedContact;
    }
    return chatRecipients[0];
  }, [blockedSet, selectedContact, chatRecipients]);

  const activeThreadMessages = useMemo(() => {
    if (!safeSelectedContact) return [];
    return messages
      .filter(
        (m) =>
          m.participants.includes(safeSelectedContact.uid) &&
          !blockedSet.has(m.senderId)
      )
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [messages, safeSelectedContact, blockedSet]);

  const handleConfirmInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteTarget || blockedSet.has(inviteTarget.uid)) return;
    setBusyId(inviteTarget.uid);
    try {
      playSound('notification');
      await onSendRequest(inviteTarget, inviteNote.trim().slice(0, 300));
      setInviteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!safeSelectedContact) return;
    const trimmed = chatInput.trim();
    if (!trimmed || blockedSet.has(safeSelectedContact.uid)) return;
    setSendingMsg(true);
    setChatInput('');
    try {
      playSound('nav');
      await onSendDirectMessage(
        { uid: safeSelectedContact.uid, fullName: safeSelectedContact.fullName },
        trimmed.slice(0, 600)
      );
    } finally {
      setSendingMsg(false);
    }
  };

  const handleConfirmReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    if (onSubmitSafetyReport) {
      await onSubmitSafetyReport({
        targetUid: reportTarget.uid,
        targetName: reportTarget.name,
        contextType: reportTarget.contextType,
        reasonCategory: reportCategory,
        details: reportDetails.trim().slice(0, 400) || 'Submitted via Student Connect safety tools.',
        messageSnippet: reportTarget.snippet,
      });
    }
    playSound('notification');
    setReportTarget(null);
    setReportDetails('');
    setSafetyFeedback(`Safety report recorded for moderation review.`);
    window.setTimeout(() => setSafetyFeedback(null), 5000);
  };

  const renderPeerStatusAction = (peer: LeaderboardEntry) => {
    const conn = connectionByPeerUid.get(peer.uid);
    if (!conn) {
      return (
        <button
          type="button"
          onClick={() => {
            playSound('click');
            setInviteTarget(peer);
          }}
          className="px-3 py-1.5 rounded-xl bg-[#0B192C] text-cyan-200 text-xs font-semibold hover:bg-[#112542] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          Connect
        </button>
      );
    }

    if (conn.status === 'accepted') {
      return (
        <button
          type="button"
          onClick={() => {
            playSound('nav');
            setSelectedContact({
              uid: peer.uid,
              fullName: peer.fullName,
              title: 'Connected Student',
              university: peer.university || 'Malaysian Campus',
              specialty: peer.course,
            });
            setTab('chat');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl hover:bg-emerald-100 cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          Chat
        </button>
      );
    }

    if (conn.status === 'pending' && conn.recipientId === profile.uid) {
      return (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={busyId === conn.id}
            onClick={async () => {
              setBusyId(conn.id);
              try {
                playSound('correct');
                await onRespondRequest(conn.id, 'accepted');
              } finally {
                setBusyId(null);
              }
            }}
            className="px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Accept
          </button>
          <button
            type="button"
            disabled={busyId === conn.id}
            onClick={async () => {
              setBusyId(conn.id);
              try {
                playSound('click');
                await onRespondRequest(conn.id, 'declined');
              } finally {
                setBusyId(null);
              }
            }}
            className="px-2.5 py-1 rounded-xl border border-slate-200 text-slate-600 text-xs hover:bg-slate-100 cursor-pointer"
          >
            Decline
          </button>
        </div>
      );
    }

    if (conn.status === 'pending') {
      return (
        <button
          type="button"
          onClick={() => {
            playSound('click');
            void onRemoveConnection(conn.id);
          }}
          title="Cancel sent invite"
          className="px-2.5 py-1 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
        >
          Cancel Invite
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={async () => {
          await onRemoveConnection(conn.id);
          setInviteTarget(peer);
        }}
        className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
      >
        Reconnect
      </button>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#091529] tracking-tight">
            Student Connect &amp; Student Chat
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Find coursemates across Malaysian campuses using internal AeroLearn IDs or scoped campus lookup.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0B192C] hover:border-blue-400 inline-flex items-center gap-2 w-fit cursor-pointer"
        >
          <Building2 className="w-4 h-4 text-blue-600" />
          Campus &amp; Privacy Settings
        </button>
      </div>

      {safetyFeedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
          <span>{safetyFeedback}</span>
          <button
            type="button"
            onClick={() => setSafetyFeedback(null)}
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Aerospace Identity Summary Strip */}
      <div className="aero-hero-panel text-white rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 border border-cyan-500/20 shadow-lg">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-display font-semibold text-[#F0F7FF]">{profile.university}</div>
            <div className="text-[11px] text-cyan-200 font-mono-num">
              AeroLearn ID: <span className="font-bold text-white">{myInternalId}</span> · Matric {maskStudentId(profile.studentId)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-5 text-xs">
          <div>
            <span className="font-mono-num font-bold text-base text-[#F0F7FF]">{sameIptaPeers.length}</span>{' '}
            <span className="text-slate-300">Campus Peers</span>
          </div>
          <div>
            <span className="font-mono-num font-bold text-base text-cyan-300">
              {acceptedConnections.length}
            </span>{' '}
            <span className="text-slate-300">Connected</span>
          </div>
          <div>
            <span className="font-mono-num font-bold text-base text-amber-300">
              {incomingRequests.length}
            </span>{' '}
            <span className="text-slate-300">Incoming</span>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-blue-100/70 border border-blue-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setTab('same-ipta');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
              tab === 'same-ipta' ? 'bg-white text-[#091529] shadow-sm' : 'text-slate-600'
            }`}
          >
            My Campus ({sameIptaPeers.length})
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setTab('all-ipta');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
              tab === 'all-ipta' ? 'bg-white text-[#091529] shadow-sm' : 'text-slate-600'
            }`}
          >
            All Campuses ({otherPeers.length})
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setTab('friends');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
              tab === 'friends' ? 'bg-white text-[#091529] shadow-sm' : 'text-slate-600'
            }`}
          >
            Connected ({acceptedConnections.length})
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setTab('requests');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'requests' ? 'bg-white text-[#091529] shadow-sm' : 'text-slate-600'
            }`}
          >
            Requests ({incomingRequests.length + outgoingRequests.length})
            {incomingRequests.length > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-cyan-500 text-[#060D1A] text-[10px] font-bold">
                {incomingRequests.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('nav');
              setTab('chat');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'chat' ? 'bg-[#0B192C] text-cyan-300 shadow-sm' : 'text-slate-700'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Student Chat
          </button>
          {blockedUids.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setTab('blocked');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer ${
                tab === 'blocked' ? 'bg-rose-600 text-white shadow-sm' : 'text-rose-700'
              }`}
            >
              <Ban className="w-3.5 h-3.5" />
              Blocked ({blockedUids.length})
            </button>
          )}
        </div>

        {(tab === 'same-ipta' || tab === 'all-ipta') && (
          <div className="flex flex-wrap items-center gap-2">
            {tab === 'all-ipta' && (
              <select
                value={selectedIptaFilter}
                onChange={(e) => setSelectedIptaFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-blue-200 rounded-xl bg-white"
              >
                <option value="ALL">All Malaysian Campuses</option>
                <optgroup label="Public Universities & Aviation Technology">
                  {MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === 'IPTA').map(
                    (u) => (
                      <option key={u.code} value={u.code}>
                        {u.code} ({u.campus})
                      </option>
                    )
                  )}
                </optgroup>
                <optgroup label="Politeknik Malaysia">
                  {MALAYSIAN_IPTA_UNIVERSITIES.filter(
                    (u) => u.institutionType === 'Politeknik'
                  ).map((u) => (
                    <option key={u.code} value={u.code}>
                      {u.code} ({u.campus})
                    </option>
                  ))}
                </optgroup>
              </select>
            )}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  tab === 'all-ipta' && selectedIptaFilter === 'ALL'
                    ? 'Search name or AL-XXXXXX ID...'
                    : 'Search name, AL-ID, or Matric...'
                }
                className="pl-8 pr-3 py-2 text-xs border border-blue-200 rounded-xl bg-white w-56 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        )}
      </div>

      {/* Private Student Chat Tab */}
      {tab === 'chat' && !safeSelectedContact && (
        <div className="aero-surface-card rounded-2xl p-8 text-center space-y-3">
          <MessageCircle className="w-9 h-9 text-blue-400 mx-auto" />
          <div className="text-base font-semibold text-[#091529]">
            No connected students yet
          </div>
          <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
            Student Chat is exclusively for student-to-student collaboration. Connect with a classmate from My Campus or All Campuses to start messaging.
          </p>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setTab('same-ipta');
            }}
            className="px-4 py-2 rounded-xl aero-btn-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            Browse My Campus Peers
          </button>
        </div>
      )}

      {tab === 'chat' && safeSelectedContact && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Contact Roster */}
          <div className="lg:col-span-4 aero-surface-card rounded-2xl p-3 space-y-1.5">
            <div className="px-2 py-1 text-[11px] font-semibold text-blue-800 uppercase tracking-wide">
              Connected Students
            </div>
            {chatRecipients.map((contact) => {
              const active = safeSelectedContact.uid === contact.uid;
              const sameUni = isSameUniversity(contact.university);
              return (
                <button
                  key={contact.uid}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSelectedContact(contact);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-sm'
                      : 'bg-white text-slate-900 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{contact.fullName}</span>
                    {sameUni && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                          active ? 'bg-cyan-400 text-[#060D1A]' : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        Same Campus
                      </span>
                    )}
                  </div>
                  <div className={`text-[11px] mt-0.5 truncate ${active ? 'text-cyan-200' : 'text-slate-500'}`}>
                    {contact.title} · {contact.university.split('—')[0].trim()}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Chat Thread */}
          <div className="lg:col-span-8 aero-surface-card rounded-2xl flex flex-col h-[500px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-blue-100 bg-white flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-[#091529]">{safeSelectedContact.fullName}</div>
                <div className="text-[11px] text-slate-500">
                  {safeSelectedContact.title} · {safeSelectedContact.specialty}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {profile.isDemo && (
                  <span className="text-[11px] text-amber-700 font-medium mr-1">Demo</span>
                )}
                {onSubmitSafetyReport && (
                  <button
                    type="button"
                    onClick={() =>
                      setReportTarget({
                        uid: safeSelectedContact.uid,
                        name: safeSelectedContact.fullName,
                        contextType: 'direct_message',
                      })
                    }
                    title="Report chat behaviour"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-amber-700 hover:border-amber-300 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                  </button>
                )}
                {onBlockUser && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      onBlockUser(safeSelectedContact.uid, safeSelectedContact.fullName);
                    }}
                    title="Block user from messaging or inviting you"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-700 hover:border-rose-300 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F4F9FF]">
              {activeThreadMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 space-y-2">
                  <MessageCircle className="w-7 h-7 text-blue-300" />
                  <p>Start a private study conversation with {safeSelectedContact.fullName}.</p>
                </div>
              ) : (
                activeThreadMessages.map((msg) => {
                  const isMine = msg.senderId === profile.uid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          isMine
                            ? 'bg-[#0B192C] text-white'
                            : 'bg-white border border-blue-100 text-slate-800 shadow-sm'
                        }`}
                      >
                        {!isMine && (
                          <div className="flex items-center justify-between gap-3 mb-0.5">
                            <span className="text-[10px] font-semibold text-blue-700">
                              {msg.senderName}
                            </span>
                            {onSubmitSafetyReport && (
                              <button
                                type="button"
                                onClick={() =>
                                  setReportTarget({
                                    uid: msg.senderId,
                                    name: msg.senderName,
                                    contextType: 'direct_message',
                                    snippet: msg.body,
                                  })
                                }
                                title="Report this message"
                                className="text-slate-300 hover:text-rose-600 cursor-pointer"
                              >
                                <Flag className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}
                        <div>{msg.body}</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Prompts + Input */}
            <div className="p-3 border-t border-blue-100 bg-white space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Want to compare turbine EGT notes?',
                  'Ready for a 3D Repair Bay co-op session?',
                  'Let us revise Brayton Cycle problems',
                ].map((quick) => (
                  <button
                    key={quick}
                    type="button"
                    onClick={() => setChatInput(quick)}
                    className="px-2.5 py-1 rounded-lg bg-[#F0F7FF] hover:bg-blue-100/70 text-[11px] text-blue-900 cursor-pointer"
                  >
                    {quick}
                  </button>
                ))}
              </div>
              <form onSubmit={handleSendText} className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={600}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Message ${safeSelectedContact.fullName}...`}
                  className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  disabled={sendingMsg || !chatInput.trim()}
                  className="px-4 py-2 rounded-xl aero-btn-primary disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Directory Tab */}
      {(tab === 'same-ipta' || tab === 'all-ipta') && (
        <div className="space-y-3">
          {tab === 'all-ipta' && selectedIptaFilter === 'ALL' && (
            <div className="p-3 rounded-xl bg-[#F0F7FF] border border-blue-200 text-[11px] text-blue-950">
              Cross-Malaysia privacy active: Select a specific campus filter above to look up by matriculation number, or search directly by unique AeroLearn ID (<span className="font-mono-num font-semibold">AL-XXXXXX</span>) or name.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredDirectory.length === 0 ? (
              <div className="md:col-span-2 xl:col-span-3 aero-surface-card rounded-2xl p-8 text-center space-y-2">
                <Users className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="text-sm font-semibold text-slate-800">No peers matched</div>
                <p className="text-xs text-slate-500">
                  Try clearing the search query or checking &ldquo;All Campuses&rdquo;.
                </p>
              </div>
            ) : (
              filteredDirectory.map((peer) => {
                const sameUni = isSameUniversity(peer.university);
                const sameCourse = isSameCourse(peer.course);
                const internalId = deriveAeroLearnId(peer.uid);
                const maskedMatric = maskStudentId(peer.studentId);
                return (
                  <div
                    key={peer.uid}
                    className={`aero-surface-card rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                      sameUni ? 'border-blue-300' : ''
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-[#091529]">{peer.fullName}</div>
                          <div className="text-[11px] font-mono-num text-slate-500">
                            {internalId} · {maskedMatric}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {sameUni && (
                            <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                              {sameCourse ? 'Same Course' : 'Same Campus'}
                            </span>
                          )}
                          {onSubmitSafetyReport && (
                            <button
                              type="button"
                              onClick={() =>
                                setReportTarget({
                                  uid: peer.uid,
                                  name: peer.fullName,
                                  contextType: 'student_profile',
                                })
                              }
                              title="Report profile"
                              className="p-1 rounded-md text-slate-400 hover:text-amber-600 cursor-pointer"
                            >
                              <Flag className="w-3 h-3" />
                            </button>
                          )}
                          {onBlockUser && (
                            <button
                              type="button"
                              onClick={() => {
                                playSound('click');
                                onBlockUser(peer.uid, peer.fullName);
                              }}
                              title="Block student"
                              className="p-1 rounded-md text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Ban className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="text-xs text-slate-700 font-medium">
                        {peer.university?.split('—')[0].trim() || 'Malaysian IPTA'}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{peer.course}</div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                        <div>
                          <div className="text-[10px] text-slate-400">XP</div>
                          <div className="font-mono-num font-semibold text-[#091529]">
                            {peer.xp.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400">Quiz</div>
                          <div className="font-mono-num font-semibold text-blue-700">
                            {peer.avgQuizScore}%
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400">Streak</div>
                          <div className="font-mono-num font-semibold text-amber-700 inline-flex items-center gap-0.5">
                            <Flame className="w-3 h-3" />
                            {peer.streakDays ?? 3}d
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="text-[11px] text-slate-500 truncate">
                        {peer.badges[0] || 'AME Student'}
                      </div>
                      {renderPeerStatusAction(peer)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Connected Friends Tab */}
      {tab === 'friends' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {acceptedConnections.length === 0 ? (
            <div className="lg:col-span-2 aero-surface-card rounded-2xl p-8 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-800">No students connected yet</div>
            </div>
          ) : (
            acceptedConnections.map((conn) => {
              const isRequester = conn.requesterId === profile.uid;
              const friendUid = isRequester ? conn.recipientId : conn.requesterId;
              const friendName = isRequester ? conn.recipientName : conn.requesterName;
              const friendUni = isRequester
                ? conn.recipientUniversity
                : conn.requesterUniversity;
              const friendCourse = isRequester ? conn.recipientCourse : conn.requesterCourse;
              const peerStats = peers.find((p) => p.uid === friendUid);

              return (
                <div
                  key={conn.id}
                  className="aero-surface-card rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#091529]">{friendName}</div>
                      <div className="text-xs text-blue-700 font-medium">
                        {deriveAeroLearnId(friendUid)} · {friendUni.split('—')[0].trim()} · {friendCourse}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          playSound('nav');
                          setSelectedContact({
                            uid: friendUid,
                            fullName: friendName,
                            title: 'Connected Student',
                            university: friendUni,
                            specialty: friendCourse,
                          });
                          setTab('chat');
                        }}
                        className="px-2.5 py-1 rounded-xl bg-[#0B192C] text-cyan-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MessageCircle className="w-3 h-3" /> Chat
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveConnection(conn.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Disconnect friend"
                      >
                        <UserMinus className="w-4 h-4" />
                      </button>
                      {onBlockUser && (
                        <button
                          type="button"
                          onClick={() => onBlockUser(friendUid, friendName)}
                          className="p-1.5 text-slate-400 hover:text-rose-700 cursor-pointer"
                          title="Block user"
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {peerStats && (
                    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-white border border-slate-100 text-xs">
                      <div>
                        <span className="text-slate-400">XP </span>
                        <span className="font-mono-num font-semibold">
                          {peerStats.xp.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Quiz </span>
                        <span className="font-mono-num font-semibold text-blue-700">
                          {peerStats.avgQuizScore}%
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Streak </span>
                        <span className="font-mono-num font-semibold text-amber-700">
                          {peerStats.streakDays ?? 3}d
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="p-2.5 rounded-xl bg-[#F0F7FF] border border-blue-100 text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-blue-800 font-medium">
                      <span className="inline-flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5" /> Study Note
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(conn.id);
                          setEditingNoteText(conn.studyNote);
                        }}
                        className="text-blue-700 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    {editingNoteId === conn.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={300}
                          value={editingNoteText}
                          onChange={(e) => setEditingNoteText(e.target.value)}
                          className="flex-1 px-2.5 py-1 text-xs border border-blue-200 rounded-lg bg-white"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await onUpdateStudyNote(conn.id, editingNoteText.trim());
                            setEditingNoteId(null);
                          }}
                          className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <p className="text-slate-700">{conn.studyNote || 'No note yet.'}</p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Pending Requests Tab */}
      {tab === 'requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="aero-surface-card rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-semibold text-[#091529]">
              Incoming Requests ({incomingRequests.length})
            </h2>
            {incomingRequests.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">No incoming friend invites right now.</p>
            ) : (
              incomingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-3.5 rounded-xl border border-blue-100 bg-white space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-[#091529]">{req.requesterName}</div>
                    <span className="text-[11px] font-mono-num text-slate-500">
                      {deriveAeroLearnId(req.requesterId)}
                    </span>
                  </div>
                  <div className="text-xs text-blue-700">{req.requesterUniversity}</div>
                  {req.studyNote && (
                    <p className="text-xs text-slate-700 bg-[#F0F7FF] border border-blue-100 rounded-lg p-2">
                      &ldquo;{req.studyNote}&rdquo;
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('correct');
                        void onRespondRequest(req.id, 'accepted');
                      }}
                      className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondRequest(req.id, 'declined')}
                      className="px-3 py-1.5 border border-slate-200 text-slate-600 text-xs rounded-xl hover:bg-slate-50 cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="aero-surface-card rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-semibold text-[#091529]">
              Sent Invites ({outgoingRequests.length})
            </h2>
            {outgoingRequests.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">No outgoing invites pending.</p>
            ) : (
              outgoingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#091529]">{req.recipientName}</div>
                    <div className="text-xs text-slate-500">
                      {deriveAeroLearnId(req.recipientId)} · {req.recipientUniversity}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      void onRemoveConnection(req.id);
                    }}
                    className="px-3 py-1.5 border border-rose-200 text-xs font-medium text-rose-700 rounded-xl hover:bg-rose-50 cursor-pointer"
                  >
                    Cancel Request
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Blocked Users Tab */}
      {tab === 'blocked' && (
        <div className="aero-surface-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#091529]">
            Blocked Accounts ({blockedUids.length})
          </h2>
          <p className="text-xs text-slate-500">
            Blocked users cannot message you or appear in your Student Connect directory.
          </p>
          <div className="space-y-2">
            {blockedUids.map((bUid) => {
              const peer = peers.find((p) => p.uid === bUid);
              return (
                <div
                  key={bUid}
                  className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {peer?.fullName || deriveAeroLearnId(bUid)}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      {deriveAeroLearnId(bUid)}
                    </div>
                  </div>
                  {onUnblockUser && (
                    <button
                      type="button"
                      onClick={() => onUnblockUser(bUid)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                    >
                      Unblock
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Send Friend Invite Modal */}
      {inviteTarget && (
        <div className="fixed inset-0 z-50 bg-[#060D1A]/65 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmInvite}
            className="bg-white rounded-2xl border border-blue-200 max-w-md w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-display font-bold text-[#091529]">
                  Connect with {inviteTarget.fullName}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {deriveAeroLearnId(inviteTarget.uid)} · {inviteTarget.university}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={2}
              maxLength={300}
              value={inviteNote}
              onChange={(e) => setInviteNote(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
              placeholder="Short study message..."
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === inviteTarget.uid}
                className="px-4 py-2 text-xs font-semibold aero-btn-primary rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Send Invite
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Safety Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-[#060D1A]/65 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReport}
            className="bg-white rounded-2xl border border-amber-200 max-w-md w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-600" />
                <div>
                  <h3 className="text-base font-display font-bold text-[#091529]">
                    Report {reportTarget.name}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Submitted to moderation &amp; institutional safety logs
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reportTarget.snippet && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 italic">
                &ldquo;{reportTarget.snippet}&rdquo;
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reason</label>
              <select
                value={reportCategory}
                onChange={(e) =>
                  setReportCategory(e.target.value as SafetyReportInput['reasonCategory'])
                }
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="harassment">Harassment or abusive language</option>
                <option value="spam">Spam or unsolicited messages</option>
                <option value="impersonation">Impersonation or wrong student identity</option>
                <option value="misconduct">Academic misconduct / inappropriate sharing</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Additional Details
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Describe the issue clearly..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
