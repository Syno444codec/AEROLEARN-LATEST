import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  MessageSquare,
  Megaphone,
  RotateCw,
  User,
  Volume2,
  Sparkles,
  ThumbsUp,
  Flag,
  Send,
  CornerDownRight,
} from 'lucide-react';
import {
  FLASHCARDS,
  GLOSSARY_TERMS,
  LEARNING_CATEGORIES,
  MALAYSIAN_IPTA_UNIVERSITIES,
} from '../data/curriculum';
import {
  ForumPost,
  ForumReply,
  PlannerTask,
  RegistrationRequest,
  UserProfile,
} from '../types/aerolearn';
import { CareerRankEvaluation } from '../types/careerRank';
import { CareerRankBadge } from './career/CareerRankBadge';
import { PWAInstallButton } from './PWAControls';
import { MotionPreference, useFeedback } from '../lib/feedbackSystem';

interface StudyToolsViewProps {
  mode: 'study-planner' | 'flashcards-glossary' | 'forum' | 'settings';
  profile: UserProfile;
  plannerTasks: PlannerTask[];
  forumPosts: ForumPost[];
  onAddTask: (task: Omit<PlannerTask, 'id' | 'userId' | 'createdAt'>) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onAddForumPost: (post: Omit<ForumPost, 'id' | 'authorId' | 'authorName' | 'authorRole' | 'createdAt'>) => void;
  forumRepliesByPost?: Record<string, ForumReply[]>;
  onAddForumReply?: (postId: string, body: string) => void;
  onToggleForumHelpful?: (postId: string) => void;
  onDeleteForumPost?: (postId: string) => void;
  onReportForumPost?: (
    post: ForumPost,
    reasonCategory: 'harassment' | 'spam' | 'impersonation' | 'misconduct',
    details: string
  ) => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onRequestProfileChange?: (req: {
    requestedUniversity: string;
    requestedCourse: string;
    requestedSemester: string;
    requestedStudentId: string;
    reason: string;
  }) => Promise<void>;
  pendingChangeRequests?: RegistrationRequest[];
  careerRank?: CareerRankEvaluation | null;
}

export const StudyToolsView: React.FC<StudyToolsViewProps> = ({
  mode,
  profile,
  plannerTasks,
  forumPosts,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddForumPost,
  forumRepliesByPost = {},
  onAddForumReply,
  onToggleForumHelpful,
  onDeleteForumPost,
  onReportForumPost,
  onUpdateProfile,
  onRequestProfileChange,
  pendingChangeRequests = [],
  careerRank,
}) => {
  const {
    soundEnabled,
    soundVolume,
    motionPreference,
    setSoundEnabled,
    setSoundVolume,
    setMotionPreference,
    playSound,
  } = useFeedback();
  // Planner state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('Gas Turbine Engines');
  const [taskDate, setTaskDate] = useState('2026-12-02');
  const [taskMinutes, setTaskMinutes] = useState(45);

  // Flashcards & Glossary state
  const [subTab, setSubTab] = useState<'flashcards' | 'glossary'>('flashcards');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [glossarySearch, setGlossarySearch] = useState('');

  // Forum state
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postCategory, setPostCategory] = useState('Gas Turbine Engines');
  const [isAnnouncement, setIsAnnouncement] = useState(false);
  const [forumCategoryFilter, setForumCategoryFilter] = useState('All');
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [reportingPost, setReportingPost] = useState<ForumPost | null>(null);
  const [reportReason, setReportReason] = useState<
    'harassment' | 'spam' | 'impersonation' | 'misconduct'
  >('misconduct');
  const [reportDetails, setReportDetails] = useState('');

  // Settings state
  const [editName, setEditName] = useState(profile.fullName);
  const [editStudentId, setEditStudentId] = useState(profile.studentId);
  const [editUniversity, setEditUniversity] = useState(
    profile.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name
  );
  const [editCourse, setEditCourse] = useState(profile.course);
  const [editSemester, setEditSemester] = useState(profile.semester);
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(Boolean(profile.leaderboardOptIn));
  const [onlineStatusOptIn, setOnlineStatusOptIn] = useState(Boolean(profile.onlineStatusOptIn));
  const [savedNotice, setSavedNotice] = useState(false);

  // Campus / Programme Change Request state
  const [showChangeRequest, setShowChangeRequest] = useState(false);
  const [reqUniversity, setReqUniversity] = useState(
    profile.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name
  );
  const [reqCourse, setReqCourse] = useState(profile.course);
  const [reqSemester, setReqSemester] = useState(profile.semester);
  const [reqStudentId, setReqStudentId] = useState(profile.studentId);
  const [reqReason, setReqReason] = useState('');
  const [reqSentNotice, setReqSentNotice] = useState<string | null>(null);

  useEffect(() => {
    setEditName(profile.fullName);
    setEditStudentId(profile.studentId);
    setEditUniversity(profile.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name);
    setEditCourse(profile.course);
    setEditSemester(profile.semester);
    setLeaderboardOptIn(Boolean(profile.leaderboardOptIn));
    setOnlineStatusOptIn(Boolean(profile.onlineStatusOptIn));
    setReqUniversity(profile.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name);
    setReqCourse(profile.course);
    setReqSemester(profile.semester);
    setReqStudentId(profile.studentId);
  }, [
    profile.uid,
    profile.fullName,
    profile.studentId,
    profile.university,
    profile.course,
    profile.semester,
    profile.leaderboardOptIn,
    profile.onlineStatusOptIn,
  ]);

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    if (!q) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        (g.abbr && g.abbr.toLowerCase().includes(q)) ||
        g.definition.toLowerCase().includes(q)
    );
  }, [glossarySearch]);

  if (mode === 'study-planner') {
    const handleCreateTask = (e: React.FormEvent) => {
      e.preventDefault();
      if (!taskTitle.trim()) return;
      onAddTask({
        title: taskTitle.trim(),
        subject: taskSubject,
        dueDate: taskDate,
        targetMinutes: taskMinutes,
        completed: false,
      });
      setTaskTitle('');
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Weekly Revision Planner &amp; Study Targets
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Schedule engineering revision blocks and track upcoming module assessments.
          </p>
        </div>

        <form
          onSubmit={handleCreateTask}
          className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
        >
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Revision Target</label>
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g. Review Chapter 02 Compressor Stall"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
            <input
              type="text"
              value={taskSubject}
              onChange={(e) => setTaskSubject(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Target Date &amp; Mins</label>
            <div className="flex gap-1.5">
              <input
                type="date"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
                className="flex-1 px-2 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="number"
                min={10}
                max={300}
                value={taskMinutes}
                onChange={(e) => setTaskMinutes(Number(e.target.value))}
                className="w-16 px-2 py-2 text-xs border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-[#0B192C] text-white text-xs font-medium rounded-lg hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Target
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          {plannerTasks.length === 0 ? (
            <div className="text-xs text-slate-500 py-6 text-center">
              No revision tasks scheduled yet. Add your first target above.
            </div>
          ) : (
            plannerTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => onToggleTask(task.id)}
                    className={`w-5 h-5 rounded-full border flex items-center justify-center cursor-pointer shrink-0 ${
                      task.completed
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 text-transparent'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </button>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-medium truncate ${
                        task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span>{task.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono-num">
                        <Calendar className="w-3 h-3" /> {task.dueDate}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{task.targetMinutes} min</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onDeleteTask(task.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Delete target"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (mode === 'flashcards-glossary') {
    const activeCard = FLASHCARDS[cardIndex % FLASHCARDS.length];
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
              Digital Flashcards &amp; Engineering Glossary
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Rapid active recall for aviation terminology, engine acronyms, and thermodynamic definitions.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
            <button
              onClick={() => setSubTab('flashcards')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                subTab === 'flashcards' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Flashcards ({FLASHCARDS.length})
            </button>
            <button
              onClick={() => setSubTab('glossary')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                subTab === 'glossary' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Glossary ({GLOSSARY_TERMS.length})
            </button>
          </div>
        </div>

        {subTab === 'flashcards' ? (
          <div className="max-w-2xl mx-auto space-y-4">
            <button
              onClick={() => setFlipped((f) => !f)}
              className={`w-full min-h-[260px] rounded-2xl border p-8 text-center flex flex-col items-center justify-center gap-3 transition-colors cursor-pointer ${
                flipped
                  ? 'bg-[#0B192C] text-white border-[#0B192C]'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-sky-400'
              }`}
            >
              <div className={`text-xs font-medium ${flipped ? 'text-sky-300' : 'text-sky-700'}`}>
                {activeCard.category} · Card {cardIndex + 1} of {FLASHCARDS.length}
              </div>
              {!flipped ? (
                <>
                  <div className="text-2xl font-display font-semibold">{activeCard.term}</div>
                  <div className="text-xs text-slate-400 inline-flex items-center gap-1 mt-2">
                    <RotateCw className="w-3.5 h-3.5" /> Click card to reveal engineering definition
                  </div>
                </>
              ) : (
                <>
                  <p className="text-base leading-relaxed max-w-lg">{activeCard.definition}</p>
                  {activeCard.formulaOrHint && (
                    <div className="mt-2 px-3 py-1.5 rounded-lg bg-white/10 text-amber-300 font-mono-num text-xs">
                      {activeCard.formulaOrHint}
                    </div>
                  )}
                </>
              )}
            </button>

            <div className="flex items-center justify-between">
              <button
                onClick={() => {
                  setFlipped(false);
                  setCardIndex((i) => (i - 1 + FLASHCARDS.length) % FLASHCARDS.length);
                }}
                className="px-4 py-2 text-xs font-medium border border-slate-200 bg-white rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Previous Card
              </button>
              <button
                onClick={() => {
                  setFlipped(false);
                  setCardIndex((i) => (i + 1) % FLASHCARDS.length);
                }}
                className="px-4 py-2 text-xs font-medium bg-sky-600 text-white rounded-lg hover:bg-sky-700 cursor-pointer"
              >
                Next Card
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={glossarySearch}
                onChange={(e) => setGlossarySearch(e.target.value)}
                placeholder="Search terms or abbreviations (e.g. FADEC, EGT, NDT)..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredGlossary.map((item) => (
                <div
                  key={item.term}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.term} {item.abbr ? `(${item.abbr})` : ''}
                    </span>
                    <span className="text-[11px] text-sky-700">{item.category}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.definition}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'forum') {
    const isStaffModerator =
      profile.role === 'institution_admin' ||
      profile.role === 'super_admin' ||
      profile.role === 'admin';

    const forumCategories = ['All', ...LEARNING_CATEGORIES.slice(0, 8)];
    const visiblePosts = forumPosts.filter(
      (p) => forumCategoryFilter === 'All' || p.category === forumCategoryFilter
    );

    const handlePost = (e: React.FormEvent) => {
      e.preventDefault();
      if (!postTitle.trim() || !postBody.trim()) return;
      playSound('notification');
      onAddForumPost({
        title: postTitle.trim(),
        body: postBody.trim(),
        category: postCategory,
        isAnnouncement: profile.role !== 'student' && isAnnouncement,
      });
      setPostTitle('');
      setPostBody('');
      setIsAnnouncement(false);
    };

    const handleSendReply = (e: React.FormEvent, postId: string) => {
      e.preventDefault();
      const draft = (replyDrafts[postId] || '').trim();
      if (!draft || !onAddForumReply) return;
      playSound('click');
      onAddForumReply(postId, draft);
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
            Academic Discussion Forum
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Collaborate with fellow aircraft engineering trainees, upvote helpful explanations, and reply in threads.
          </p>
        </div>

        <form
          onSubmit={handlePost}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              maxLength={140}
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="Thread title or technical question..."
              className="md:col-span-2 px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-cyan-500"
            />
            <select
              value={postCategory}
              onChange={(e) => setPostCategory(e.target.value)}
              className="px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-white"
            >
              {LEARNING_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            required
            maxLength={1200}
            value={postBody}
            onChange={(e) => setPostBody(e.target.value)}
            placeholder="Share formula tips, inspection questions, or study notes..."
            className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-cyan-500"
          />
          <div className="flex items-center justify-between">
            {profile.role !== 'student' ? (
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnnouncement}
                  onChange={(e) => setIsAnnouncement(e.target.checked)}
                  className="accent-cyan-600"
                />
                Pin as Official Academy Announcement
              </label>
            ) : (
              <span className="text-[11px] text-slate-500">
                Keep questions respectful and free of unverified AMM tolerances.
              </span>
            )}
            <button
              type="submit"
              className="px-4 py-2 bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white text-xs font-semibold rounded-xl hover:opacity-95 cursor-pointer"
            >
              Publish Thread
            </button>
          </div>
        </form>

        {/* Category Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5">
          {forumCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                playSound('click');
                setForumCategoryFilter(cat);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                forumCategoryFilter === cat
                  ? 'bg-[#071529] text-cyan-200 border-cyan-400'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-cyan-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="space-y-3.5">
          {visiblePosts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
              No forum threads in this category yet. Start the first discussion above!
            </div>
          ) : (
            visiblePosts.map((post) => {
              const replies = forumRepliesByPost[post.id] || [];
              const voterIds = post.helpfulVoterIds || [];
              const hasVoted = voterIds.includes(profile.uid);
              const helpfulTotal = post.helpfulCount ?? voterIds.length;
              const isExpanded = expandedPostId === post.id;
              const canDelete =
                Boolean(onDeleteForumPost) &&
                !post.id.startsWith('init-') &&
                (post.authorId === profile.uid || isStaffModerator);

              return (
                <div
                  key={post.id}
                  className={`rounded-2xl border p-5 space-y-3 shadow-sm ${
                    post.isAnnouncement ? 'bg-amber-50/80 border-amber-300' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-sky-800 inline-flex items-center gap-1.5">
                      {post.isAnnouncement ? (
                        <Megaphone className="w-3.5 h-3.5 text-amber-700" />
                      ) : (
                        <MessageSquare className="w-3.5 h-3.5 text-cyan-600" />
                      )}
                      {post.isAnnouncement ? 'Academy Announcement' : 'Academic Thread'} · {post.category}
                    </span>
                    <span className="text-slate-500">
                      {post.authorName} ({post.authorRole.replace('_', ' ')})
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{post.title}</h3>
                    <p className="text-sm text-slate-700 leading-relaxed mt-1 whitespace-pre-wrap">
                      {post.body}
                    </p>
                  </div>

                  {/* Thread Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-2">
                      {onToggleForumHelpful && (
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            onToggleForumHelpful(post.id);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium cursor-pointer transition-colors ${
                            hasVoted
                              ? 'bg-[#071529] text-cyan-300 border-cyan-500/40'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-cyan-400'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          Helpful ({helpfulTotal})
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setExpandedPostId(isExpanded ? null : post.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:border-cyan-400 font-medium cursor-pointer"
                      >
                        <CornerDownRight className="w-3.5 h-3.5" />
                        {isExpanded ? 'Hide Replies' : `Replies (${replies.length || post.repliesCount || 0})`}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {onReportForumPost && post.authorId !== profile.uid && (
                        <button
                          type="button"
                          onClick={() => {
                            setReportingPost(post);
                            setReportReason('misconduct');
                            setReportDetails('');
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 cursor-pointer"
                          title="Report thread"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          Report
                        </button>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteForumPost?.(post.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete thread"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expanded Replies Thread */}
                  {isExpanded && (
                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      {replies.length === 0 ? (
                        <div className="text-xs text-slate-500 pl-2">
                          No replies yet. Add the first helpful engineering note below.
                        </div>
                      ) : (
                        <div className="space-y-2 pl-3 border-l-2 border-cyan-500/40">
                          {replies.map((rep) => (
                            <div
                              key={rep.id}
                              className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between text-[11px] text-slate-500">
                                <span className="font-semibold text-slate-800">
                                  {rep.authorName} ({rep.authorRole.replace('_', ' ')})
                                </span>
                                <span className="font-mono-num">
                                  {new Date(rep.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                                {rep.body}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {onAddForumReply && (
                        <form
                          onSubmit={(e) => handleSendReply(e, post.id)}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            maxLength={600}
                            value={replyDrafts[post.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                            }
                            placeholder="Write a helpful peer reply..."
                            className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-cyan-500"
                          />
                          <button
                            type="submit"
                            className="px-3.5 py-2 bg-[#071529] text-cyan-200 text-xs font-semibold rounded-xl hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Reply
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Report Post Modal */}
        {reportingPost && onReportForumPost && (
          <div className="fixed inset-0 z-50 bg-[#050C1B]/75 flex items-center justify-center p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onReportForumPost(reportingPost, reportReason, reportDetails.trim());
                setReportingPost(null);
              }}
              className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xl"
            >
              <div className="text-sm font-semibold text-slate-900">
                Report Forum Thread for Academic Review
              </div>
              <div className="text-xs text-slate-600 truncate">
                Thread: <strong>{reportingPost.title}</strong>
              </div>
              <div className="space-y-2 text-xs">
                <label className="block font-medium text-slate-700">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) =>
                    setReportReason(
                      e.target.value as 'harassment' | 'spam' | 'impersonation' | 'misconduct'
                    )
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="misconduct">Inappropriate or unsafe technical content</option>
                  <option value="spam">Spam or off-topic self-promotion</option>
                  <option value="harassment">Harassment or abusive language</option>
                  <option value="impersonation">Impersonation</option>
                </select>
                <label className="block font-medium text-slate-700">Additional Context (optional)</label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe why this thread needs moderator review..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportingPost(null)}
                  className="px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-xl text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-amber-600 text-white rounded-xl hover:bg-amber-700 cursor-pointer"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Settings & Profile Management
  const isAuthenticatedRecord = !profile.isDemo;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAuthenticatedRecord) {
      onUpdateProfile({
        fullName: editName.trim() || profile.fullName,
        leaderboardOptIn,
        onlineStatusOptIn,
      });
    } else {
      onUpdateProfile({
        fullName: editName.trim() || profile.fullName,
        studentId: editStudentId.trim() || profile.studentId,
        university: editUniversity,
        course: editCourse.trim() || profile.course,
        semester: editSemester.trim() || profile.semester,
        leaderboardOptIn,
        onlineStatusOptIn,
      });
    }
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleSubmitChangeRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRequestProfileChange) return;
    await onRequestProfileChange({
      requestedUniversity: reqUniversity,
      requestedCourse: reqCourse.trim() || profile.course,
      requestedSemester: reqSemester.trim() || profile.semester,
      requestedStudentId: reqStudentId.trim() || profile.studentId,
      reason: reqReason.trim() || 'Campus / programme record update request',
    });
    setReqReason('');
    setShowChangeRequest(false);
    setReqSentNotice('Academic record change request submitted for administrator review.');
    window.setTimeout(() => setReqSentNotice(null), 5000);
  };

  const selectedIptaObj =
    MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === editUniversity) ||
    MALAYSIAN_IPTA_UNIVERSITIES[0];

  const requestedIptaObj =
    MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === reqUniversity) ||
    MALAYSIAN_IPTA_UNIVERSITIES[0];

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Profile, Privacy &amp; IPTA / Politeknik Settings
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your display name, privacy preferences, and verified Malaysian IPTA or Politeknik academic records.
        </p>
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
          <div className="w-12 h-12 rounded-full bg-[#0B192C] text-white flex items-center justify-center font-display font-semibold">
            {profile.photoUrl ? (
              <img
                src={profile.photoUrl}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover"
              />
            ) : (
              <User className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900">{profile.fullName}</div>
            <div className="text-xs text-slate-500">
              {profile.email} · Role: <span className="capitalize">{profile.role.replace('_', ' ')}</span>
            </div>
          </div>
        </div>

        {careerRank && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-1.5 rounded-lg bg-[#0B192C] shrink-0">
                  <CareerRankBadge
                    rank={careerRank.currentRank}
                    size="sm"
                    provisional={careerRank.status !== 'verified'}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="font-medium text-sky-700">{careerRank.pathwayLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{careerRank.currentRank.code}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-medium ${
                        careerRank.status === 'verified' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {careerRank.statusLabel}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {careerRank.currentRank.title}
                  </div>
                  <div className="text-[11px] text-slate-500 line-clamp-1">
                    {careerRank.progressSummary}
                  </div>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 font-mono-num shrink-0">
                Level {careerRank.currentRank.level}/10
              </div>
            </div>
            <p className="text-[11px] text-slate-500 border-t border-slate-200/80 pt-2">
              Note: XP and Career Rank are self-study progress indicators computed locally; authoritative institutional assessment requires verified official academic records.
            </p>
          </div>
        )}

        {isAuthenticatedRecord && (
          <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
            Academic campus, programme, semester, and matric ID are locked after onboarding to preserve institution isolation. Submit a Change Request below if you transferred campuses or changed semester.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Matric / Student ID {isAuthenticatedRecord ? '(Locked)' : ''}
            </label>
            <input
              type="text"
              disabled={isAuthenticatedRecord}
              value={editStudentId}
              onChange={(e) => setEditStudentId(e.target.value)}
              className={`w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg font-mono-num ${
                isAuthenticatedRecord ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : ''
              }`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Malaysian IPTA / Politeknik {isAuthenticatedRecord ? '(Locked)' : ''}
            </label>
            <select
              disabled={isAuthenticatedRecord}
              value={editUniversity}
              onChange={(e) => {
                const nextUni = e.target.value;
                setEditUniversity(nextUni);
                const found = MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === nextUni);
                if (found && found.courses.length > 0) {
                  setEditCourse(found.courses[0]);
                }
              }}
              className={`w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg ${
                isAuthenticatedRecord ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : 'bg-white'
              }`}
            >
              <optgroup label="Public Universities (IPTA)">
                {MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === 'IPTA').map(
                  (uni) => (
                    <option key={uni.code} value={uni.name}>
                      {uni.name} ({uni.campus})
                    </option>
                  )
                )}
              </optgroup>
              <optgroup label="Politeknik Malaysia">
                {MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === 'Politeknik').map(
                  (uni) => (
                    <option key={uni.code} value={uni.name}>
                      {uni.name} ({uni.campus})
                    </option>
                  )
                )}
              </optgroup>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Course / Programme {isAuthenticatedRecord ? '(Locked)' : ''}
            </label>
            <select
              disabled={isAuthenticatedRecord}
              value={
                selectedIptaObj.courses.includes(editCourse)
                  ? editCourse
                  : selectedIptaObj.courses[0]
              }
              onChange={(e) => setEditCourse(e.target.value)}
              className={`w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg ${
                isAuthenticatedRecord ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : 'bg-white'
              }`}
            >
              {selectedIptaObj.courses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Semester {isAuthenticatedRecord ? '(Locked)' : ''}
            </label>
            <input
              type="text"
              disabled={isAuthenticatedRecord}
              value={editSemester}
              onChange={(e) => setEditSemester(e.target.value)}
              className={`w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg ${
                isAuthenticatedRecord ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : ''
              }`}
            />
          </div>
        </div>

        {/* Privacy Controls (Default: Opt-out / Private Cross-Campus) */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="text-xs font-semibold text-slate-900">Privacy &amp; Visibility Controls</div>
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={leaderboardOptIn}
              onChange={(e) => setLeaderboardOptIn(e.target.checked)}
              className="mt-0.5 accent-sky-600"
            />
            <span>
              <strong className="text-slate-900">Global Leaderboard Opt-In:</strong> Allow peers at other Malaysian campuses to view my leaderboard ranking and study stats (Default: Off — same-campus only).
            </span>
          </label>
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={onlineStatusOptIn}
              onChange={(e) => setOnlineStatusOptIn(e.target.checked)}
              className="mt-0.5 accent-sky-600"
            />
            <span>
              <strong className="text-slate-900">Study Presence Visibility:</strong> Share active study streak indicator with connected coursemates (Default: Off).
            </span>
          </label>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="submit"
            className="px-5 py-2.5 bg-sky-600 text-white text-xs font-medium rounded-xl hover:bg-sky-700 cursor-pointer"
          >
            Save Settings
          </button>
          {savedNotice && (
            <span className="text-xs text-emerald-700 font-medium">Settings saved.</span>
          )}
        </div>
      </form>

      {isAuthenticatedRecord && onRequestProfileChange && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Academic Record Change Requests
              </h2>
              <p className="text-xs text-slate-500">
                Campus transfers and semester promotions require administrator approval.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowChangeRequest((v) => !v)}
              className="px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              {showChangeRequest ? 'Hide Change Form' : 'Request Campus / Semester Change'}
            </button>
          </div>

          {reqSentNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {reqSentNotice}
            </div>
          )}

          {showChangeRequest && (
            <form onSubmit={handleSubmitChangeRequest} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="text-xs font-semibold text-slate-900">New Campus / Programme Change Request</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">Requested Institution</label>
                  <select
                    value={reqUniversity}
                    onChange={(e) => {
                      const nextUni = e.target.value;
                      setReqUniversity(nextUni);
                      const found = MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === nextUni);
                      if (found && found.courses.length > 0) setReqCourse(found.courses[0]);
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    {MALAYSIAN_IPTA_UNIVERSITIES.map((u) => (
                      <option key={u.code} value={u.name}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">Requested Programme</label>
                  <select
                    value={requestedIptaObj.courses.includes(reqCourse) ? reqCourse : requestedIptaObj.courses[0]}
                    onChange={(e) => setReqCourse(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    {requestedIptaObj.courses.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">Requested Semester</label>
                  <input
                    type="text"
                    required
                    value={reqSemester}
                    onChange={(e) => setReqSemester(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">Matric / Student ID</label>
                  <input
                    type="text"
                    required
                    value={reqStudentId}
                    onChange={(e) => setReqStudentId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">Reason / Supporting Note</label>
                  <input
                    type="text"
                    required
                    maxLength={300}
                    value={reqReason}
                    onChange={(e) => setReqReason(e.target.value)}
                    placeholder="e.g. Semester promotion or campus transfer"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#0B192C] text-white text-xs font-medium rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Submit Change Request
              </button>
            </form>
          )}

          {pendingChangeRequests.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-800">Submitted Requests</div>
              {pendingChangeRequests.map((r) => (
                <div key={r.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-medium text-slate-900">
                      {r.requestType === 'campus_change'
                        ? `Campus / Semester Change (${r.requestedUniversity || r.institutionId})`
                        : 'Academic Record Request'}
                    </div>
                    {r.reason && <div className="text-[11px] text-slate-500">{r.reason}</div>}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-medium uppercase ${
                      r.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : r.status === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Audio & Motion Feedback Preferences */}
      <div className="aero-surface-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-blue-600" />
              Audio &amp; Animation Preferences
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Customize subtle aerospace UI sound effects, volume level, and motion accessibility.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playSound('xp');
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              soundEnabled
                ? 'bg-[#0B192C] text-cyan-300'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {soundEnabled ? 'Sound: ON' : 'Sound: OFF'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span>Feedback Volume</span>
              <span className="font-mono-num text-blue-700">{Math.round(soundVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(soundVolume * 100)}
              onChange={(e) => setSoundVolume(Number(e.target.value) / 100)}
              disabled={!soundEnabled}
              className="w-full accent-blue-600 cursor-pointer disabled:opacity-40"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
            <div className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
              Animation Mode
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'system', label: 'System' },
                  { id: 'full', label: 'Full' },
                  { id: 'reduced', label: 'Reduced' },
                ] as { id: MotionPreference; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setMotionPreference(opt.id);
                  }}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                    motionPreference === opt.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile App Installation & Offline Mode */}
      <div className="aero-surface-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900">
            Mobile App (iPhone &amp; Android)
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Install AEROLEARN to your Home Screen for full-screen launch, touch-ready 3D Repair Bay controls, and offline cached study notes.
          </p>
        </div>
        <div className="shrink-0">
          <PWAInstallButton variant="card" />
        </div>
      </div>
    </div>
  );
};
