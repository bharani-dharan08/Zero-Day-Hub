import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Eye, Plus, Trash2, X } from 'lucide-react';
import {
  deleteManagedItem,
  saveManagedItem,
  seedStarterCatalogToFirestore,
  subscribeManagedCollection,
  updateContentStatus,
} from '../../services/firestoreService';
import type {
  AnnouncementCategory,
  ContentStatus,
  DifficultyLevel,
  EventType,
  KitAvailability,
  KitCategory,
  ManagedCollection,
  RegistrationStatus,
  TechCategory,
  UserRole,
} from '../../types/models';
import { VISUAL_ASSETS } from '../../data/sampleCatalog';
import { canManageCollection, canManageGlobalContent, canPublishContent } from '../../utils/rbac';
import {
  SCHEMA_LIMITS,
  sanitizeStringList,
  slugify,
  validateContentBase,
  validateEventSchedule,
} from '../../utils/validation';
import { SurfaceCard } from '../ui/Card';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { SearchInput, SelectField, TextAreaField, TextInput } from '../ui/FormField';
import { SegmentedControl } from '../ui/SegmentedControl';
import { CopyButton, StatusAlert } from '../ui/FeedbackStates';

interface ContentManagerPanelProps {
  role: UserRole;
  actorUid: string;
  actorEmail?: string;
}

type AnyManagedDoc = {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: ContentStatus;
  category?: string;
  level?: DifficultyLevel;
  difficulty?: DifficultyLevel;
  duration?: string;
  prerequisites?: string;
  outcomes?: string[];
  lessons?: string[];
  instructorName?: string;
  instructorIds?: string[];
  estimatedHours?: string;
  toolsRequired?: string[];
  repoUrl?: string;
  components?: string[];
  availability?: KitAvailability;
  indicativePriceInr?: number;
  eventType?: EventType;
  startTime?: string;
  endTime?: string;
  timeZone?: string;
  location?: string;
  registrationStatus?: RegistrationStatus;
  capacity?: number;
  imageUrl?: string;
};

const COLLECTION_OPTIONS: { value: ManagedCollection; label: string }[] = [
  { value: 'courses', label: 'Courses' },
  { value: 'projects', label: 'Projects' },
  { value: 'products', label: 'Kits' },
  { value: 'events', label: 'Events' },
  { value: 'announcements', label: 'Announcements' },
];

const STATUS_FILTER_OPTIONS: readonly { value: 'all' | ContentStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
];

const TECH_CATEGORIES: TechCategory[] = [
  'Cybersecurity',
  'Embedded & IoT',
  'Robotics',
  'Cloud & DevOps',
  'Software Engineering',
  'Applied AI',
];

const KIT_CATEGORIES: KitCategory[] = [
  'Electronics & IoT',
  'Robotics',
  'Cybersecurity Hardware',
  'Developer Toolkits',
];

const EVENT_TYPES: EventType[] = ['Webinar', 'Workshop', 'Bootcamp', 'Masterclass', 'Hackathon'];

const ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = ['Platform', 'Courses', 'Kits', 'Events'];

export function ContentManagerPanel({
  role,
  actorUid,
  actorEmail,
}: ContentManagerPanelProps) {
  const allowedCollections = COLLECTION_OPTIONS.filter((opt) =>
    role === 'instructor' ? opt.value === 'courses' : canManageCollection(role, opt.value)
  );

  const [activeCollection, setActiveCollection] = useState<ManagedCollection>(
    allowedCollections[0]?.value || 'courses'
  );
  const [items, setItems] = useState<AnyManagedDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Table search & status filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContentStatus>('all');

  const [editingDoc, setEditingDoc] = useState<AnyManagedDoc | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<AnyManagedDoc | null>(null);

  // Shared editor state
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ContentStatus>('draft');
  const [imageUrl, setImageUrl] = useState<string>(VISUAL_ASSETS.courseSecurity);
  const [category, setCategory] = useState<string>('Cybersecurity');
  const [level, setLevel] = useState<DifficultyLevel>('Beginner');
  const [duration, setDuration] = useState('6 Weeks');
  const [prerequisites, setPrerequisites] = useState('');
  const [listText, setListText] = useState('');
  const [lessonsText, setLessonsText] = useState('');
  const [instructorName, setInstructorName] = useState('');
  const [instructorIdsText, setInstructorIdsText] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [availability, setAvailability] = useState<KitAvailability>('preorder_interest');
  const [priceInr, setPriceInr] = useState('2999');
  const [eventType, setEventType] = useState<EventType>('Workshop');
  const [startTime, setStartTime] = useState('2027-01-20T18:00:00+05:30');
  const [endTime, setEndTime] = useState('2027-01-20T20:00:00+05:30');
  const [timeZone, setTimeZone] = useState('Asia/Kolkata (IST)');
  const [eventLocation, setEventLocation] = useState('Live Online Session');
  const [registrationStatus, setRegistrationStatus] = useState<RegistrationStatus>('open');
  const [capacity, setCapacity] = useState('80');
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setLoading(true);
    setError(null);
    const unsub = subscribeManagedCollection<AnyManagedDoc>(
      activeCollection,
      50,
      (docs) => {
        setItems(docs);
        setLoading(false);
      },
      (err) => {
        setError(
          err.message.includes('permission')
            ? 'Your account role does not have permission to query this collection, or your email is not verified yet.'
            : 'Unable to load records from Firestore.'
        );
        setLoading(false);
      },
      role === 'instructor' ? actorUid : undefined
    );
    return () => unsub();
  }, [activeCollection, role, actorUid]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.slug.toLowerCase().includes(q) &&
        !(item.category || item.eventType || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, searchTerm, statusFilter]);

  function openNewForm() {
    setEditingDoc(null);
    setTitle('');
    setSlug('');
    setDescription('');
    setStatus('draft');
    setImageUrl(
      activeCollection === 'products'
        ? VISUAL_ASSETS.kitRobotics
        : activeCollection === 'projects'
          ? VISUAL_ASSETS.projectRover
          : activeCollection === 'events'
            ? VISUAL_ASSETS.eventArena
            : VISUAL_ASSETS.courseSecurity
    );
    setCategory(
      activeCollection === 'products'
        ? 'Electronics & IoT'
        : activeCollection === 'announcements'
          ? 'Platform'
          : 'Cybersecurity'
    );
    setLevel('Beginner');
    setDuration(activeCollection === 'projects' ? '8 Hours' : '6 Weeks');
    setPrerequisites('');
    setListText('');
    setLessonsText('');
    setInstructorName('');
    setInstructorIdsText('');
    setRepoUrl('');
    setAvailability('preorder_interest');
    setPriceInr('2999');
    setEventType('Workshop');
    setStartTime('2027-01-20T18:00:00+05:30');
    setEndTime('2027-01-20T20:00:00+05:30');
    setTimeZone('Asia/Kolkata (IST)');
    setEventLocation('Live Online Session');
    setRegistrationStatus('open');
    setCapacity('80');
    setFormErrors({});
    setShowEditor(true);
  }

  function openEditForm(item: AnyManagedDoc) {
    setEditingDoc(item);
    setTitle(item.title || '');
    setSlug(item.slug || '');
    setDescription(item.description || '');
    setStatus(item.status || 'draft');
    setImageUrl(item.imageUrl || '');
    setCategory(item.category || 'Cybersecurity');
    setLevel(item.level || item.difficulty || 'Beginner');
    setDuration(item.duration || item.estimatedHours || '6 Weeks');
    setPrerequisites(item.prerequisites || '');
    setListText((item.outcomes || item.toolsRequired || item.components || []).join(', '));
    setLessonsText((item.lessons || []).join(', '));
    setInstructorName(item.instructorName || '');
    setInstructorIdsText((item.instructorIds || []).join(', '));
    setRepoUrl(item.repoUrl || '');
    setAvailability(item.availability || 'preorder_interest');
    setPriceInr(item.indicativePriceInr ? String(item.indicativePriceInr) : '');
    setEventType(item.eventType || 'Workshop');
    setStartTime(item.startTime || '');
    setEndTime(item.endTime || '');
    setTimeZone(item.timeZone || 'Asia/Kolkata (IST)');
    setEventLocation(item.location || '');
    setRegistrationStatus(item.registrationStatus || 'open');
    setCapacity(item.capacity ? String(item.capacity) : '80');
    setFormErrors({});
    setShowEditor(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const computedSlug = slug.trim() || slugify(title);
    const effectiveStatus: ContentStatus = canPublishContent(role)
      ? status
      : editingDoc?.status || 'draft';

    const baseCheck = validateContentBase({
      title,
      slug: computedSlug,
      description,
      imageUrl: activeCollection === 'announcements' ? undefined : imageUrl,
      status: effectiveStatus,
    });

    const combinedErrors = { ...baseCheck.errors };
    if (activeCollection === 'events') {
      const parsedCap = capacity ? Number(capacity) : undefined;
      const evCheck = validateEventSchedule({
        startTime,
        endTime,
        timeZone,
        eventType,
        capacity: parsedCap,
      });
      Object.assign(combinedErrors, evCheck.errors);
    }

    if (Object.keys(combinedErrors).length > 0) {
      setFormErrors(combinedErrors);
      return;
    }

    setFormErrors({});
    setSaving(true);

    try {
      let data: Record<string, unknown> = {
        title: title.trim(),
        slug: computedSlug,
        description: description.trim(),
        status: effectiveStatus,
      };

      if (activeCollection === 'courses') {
        data = {
          ...data,
          category,
          level,
          duration: duration.trim().slice(0, SCHEMA_LIMITS.durationMax) || '6 Weeks',
          prerequisites: prerequisites.trim().slice(0, SCHEMA_LIMITS.prerequisitesMax),
          outcomes: sanitizeStringList(listText, SCHEMA_LIMITS.outcomesMaxCount, 120),
          lessons: sanitizeStringList(lessonsText, SCHEMA_LIMITS.lessonsMaxCount, 140),
          instructorName: instructorName.trim().slice(0, SCHEMA_LIMITS.instructorNameMax),
          instructorIds: sanitizeStringList(
            instructorIdsText,
            SCHEMA_LIMITS.instructorIdsMaxCount,
            128
          ),
          imageUrl: imageUrl.trim(),
        };
      } else if (activeCollection === 'projects') {
        data = {
          ...data,
          category,
          difficulty: level,
          estimatedHours: duration.trim().slice(0, SCHEMA_LIMITS.durationMax) || '6 Hours',
          toolsRequired: sanitizeStringList(listText, SCHEMA_LIMITS.toolsMaxCount, 80),
          repoUrl: repoUrl.trim().slice(0, SCHEMA_LIMITS.repoUrlMax),
          imageUrl: imageUrl.trim(),
        };
      } else if (activeCollection === 'products') {
        data = {
          ...data,
          category,
          difficulty: level,
          components: sanitizeStringList(listText, SCHEMA_LIMITS.componentsMaxCount, 100),
          availability,
          indicativePriceInr: priceInr ? Math.max(0, Math.round(Number(priceInr))) : 0,
          imageUrl: imageUrl.trim(),
        };
      } else if (activeCollection === 'events') {
        data = {
          ...data,
          eventType,
          startTime: startTime.trim(),
          endTime: endTime.trim(),
          timeZone: timeZone.trim(),
          location: eventLocation.trim() || 'Online',
          registrationStatus,
          capacity: capacity ? Math.max(1, Math.round(Number(capacity))) : 50,
          imageUrl: imageUrl.trim(),
        };
      } else if (activeCollection === 'announcements') {
        data = {
          ...data,
          category,
        };
      }

      await saveManagedItem({
        collectionName: activeCollection,
        existingId: editingDoc?.id,
        data,
        actorUid,
        actorEmail,
      });

      setShowEditor(false);
      setEditingDoc(null);
      setFeedback(
        editingDoc
          ? `Saved changes to "${title.trim()}".`
          : `Created "${title.trim()}" (${effectiveStatus}).`
      );
    } catch {
      setError(
        'Firestore rejected this write. Verify that your account email is verified and your role has permission for this collection.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(item: AnyManagedDoc) {
    if (!canPublishContent(role)) return;
    setError(null);
    setFeedback(null);
    const nextStatus: ContentStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      await updateContentStatus({
        collectionName: activeCollection,
        id: item.id,
        title: item.title,
        status: nextStatus,
        actorUid,
        actorEmail,
      });
      setFeedback(`"${item.title}" is now ${nextStatus}.`);
    } catch {
      setError('Could not update publication status. Verify permissions and email verification.');
    }
  }

  async function handleDelete(item: AnyManagedDoc) {
    if (!canManageGlobalContent(role)) return;
    setError(null);
    setFeedback(null);
    try {
      await deleteManagedItem({
        collectionName: activeCollection,
        id: item.id,
        title: item.title,
        actorUid,
        actorEmail,
      });
      setFeedback(`Deleted "${item.title}".`);
    } catch {
      setError('Could not delete document from Firestore.');
    }
  }

  async function handleSeedStarter() {
    if (!canManageGlobalContent(role)) return;
    setSeeding(true);
    setError(null);
    setFeedback(null);
    try {
      const count = await seedStarterCatalogToFirestore({ uid: actorUid, email: actorEmail });
      setFeedback(
        `Published ${count} starter catalog records directly to live Firestore. Public pages now serve live database content.`
      );
    } catch {
      setError(
        'Could not publish starter catalog. Confirm your email is verified and rules are deployed.'
      );
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SegmentedControl<ManagedCollection>
          ariaLabel="Select managed collection"
          layoutGroupId="cms-collection-tabs"
          value={activeCollection}
          onChange={(next) => {
            setActiveCollection(next);
            setShowEditor(false);
            setFeedback(null);
            setSearchTerm('');
            setStatusFilter('all');
          }}
          options={allowedCollections}
        />

        <div className="flex flex-wrap items-center gap-2">
          {canManageGlobalContent(role) && items.length === 0 && !loading && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={seeding}
              onClick={handleSeedStarter}
            >
              {seeding ? 'Publishing Starter Catalog...' : 'Publish Starter Catalog (13 Items)'}
            </Button>
          )}
          {role !== 'instructor' && (
            <Button type="button" size="sm" onClick={openNewForm}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              New Entry
            </Button>
          )}
        </div>
      </div>

      {error && <StatusAlert tone="error">{error}</StatusAlert>}
      {feedback && <StatusAlert tone="success">{feedback}</StatusAlert>}

      {showEditor && (
        <SurfaceCard className="p-6 space-y-5 border-white/[0.14]">
          <form onSubmit={handleSave} noValidate className="space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
              <h2 className="font-display text-lg font-semibold text-white">
                {editingDoc ? `Edit ${activeCollection} entry` : `Create ${activeCollection} entry`}
              </h2>
              <button
                type="button"
                aria-label="Close editor"
                onClick={() => setShowEditor(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextInput
                id="cms-title"
                label="Title"
                type="text"
                maxLength={SCHEMA_LIMITS.titleMax}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!editingDoc) setSlug(slugify(e.target.value));
                }}
                error={formErrors.title}
              />

              <TextInput
                id="cms-slug"
                label="URL Slug"
                type="text"
                mono
                maxLength={SCHEMA_LIMITS.slugMax}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                error={formErrors.slug}
              />
            </div>

            <TextAreaField
              id="cms-desc"
              label="Description"
              rows={3}
              maxLength={SCHEMA_LIMITS.descriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              error={formErrors.description}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {activeCollection !== 'events' && (
                <SelectField
                  id="cms-cat"
                  label="Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {(activeCollection === 'products'
                    ? KIT_CATEGORIES
                    : activeCollection === 'announcements'
                      ? ANNOUNCEMENT_CATEGORIES
                      : TECH_CATEGORIES
                  ).map((cat) => (
                    <option key={cat} value={cat} className="bg-[#0C1017]">
                      {cat}
                    </option>
                  ))}
                </SelectField>
              )}

              {(activeCollection === 'courses' ||
                activeCollection === 'projects' ||
                activeCollection === 'products') && (
                <SelectField
                  id="cms-level"
                  label="Difficulty Level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as DifficultyLevel)}
                >
                  {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                    <option key={lvl} value={lvl} className="bg-[#0C1017]">
                      {lvl}
                    </option>
                  ))}
                </SelectField>
              )}

              {canPublishContent(role) && (
                <SelectField
                  id="cms-status"
                  label="Publication Status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ContentStatus)}
                >
                  <option value="draft" className="bg-[#0C1017]">
                    Draft (hidden from public)
                  </option>
                  <option value="published" className="bg-[#0C1017]">
                    Published (live on site)
                  </option>
                  <option value="archived" className="bg-[#0C1017]">
                    Archived
                  </option>
                </SelectField>
              )}
            </div>

            {(activeCollection === 'courses' || activeCollection === 'projects') && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TextInput
                  id="cms-duration"
                  label={activeCollection === 'courses' ? 'Duration' : 'Estimated Effort'}
                  type="text"
                  maxLength={SCHEMA_LIMITS.durationMax}
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />

                <TextInput
                  id="cms-list"
                  label={
                    activeCollection === 'courses'
                      ? 'Learning Outcomes (comma-separated)'
                      : 'Required Tools (comma-separated)'
                  }
                  type="text"
                  value={listText}
                  onChange={(e) => setListText(e.target.value)}
                  placeholder="Wireshark, Linux VM, Logic Analyzer"
                />
              </div>
            )}

            {activeCollection === 'projects' && (
              <TextInput
                id="cms-repo"
                label="Reference Repository URL (optional, https://)"
                type="url"
                mono
                maxLength={SCHEMA_LIMITS.repoUrlMax}
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/..."
              />
            )}

            {activeCollection === 'courses' && (
              <div className="space-y-4">
                <TextInput
                  id="cms-lessons"
                  label="Course Lessons (comma-separated, up to 24)"
                  type="text"
                  value={lessonsText}
                  onChange={(e) => setLessonsText(e.target.value)}
                  placeholder="Packet Capture Fundamentals, Wireshark Filters, Suricata Rules"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <TextInput
                    id="cms-inst-name"
                    label="Lead Instructor / Mentor Name"
                    type="text"
                    maxLength={SCHEMA_LIMITS.instructorNameMax}
                    value={instructorName}
                    onChange={(e) => setInstructorName(e.target.value)}
                    placeholder="e.g., Arjun Subramanian"
                  />
                  <TextInput
                    id="cms-prereq"
                    label="Prerequisites"
                    type="text"
                    maxLength={SCHEMA_LIMITS.prerequisitesMax}
                    value={prerequisites}
                    onChange={(e) => setPrerequisites(e.target.value)}
                  />
                  {canManageGlobalContent(role) && (
                    <TextInput
                      id="cms-inst"
                      label="Assigned Instructor UIDs (comma-separated)"
                      type="text"
                      mono
                      value={instructorIdsText}
                      onChange={(e) => setInstructorIdsText(e.target.value)}
                      placeholder="uid_1, uid_2"
                    />
                  )}
                </div>
              </div>
            )}

            {activeCollection === 'products' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <SelectField
                  id="cms-avail"
                  label="Availability"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as KitAvailability)}
                >
                  <option value="in_stock" className="bg-[#0C1017]">
                    Catalog Ready
                  </option>
                  <option value="preorder_interest" className="bg-[#0C1017]">
                    Registering Interest
                  </option>
                  <option value="out_of_stock" className="bg-[#0C1017]">
                    Currently Unavailable
                  </option>
                </SelectField>
                <TextInput
                  id="cms-price"
                  label="Indicative Price (INR, display only)"
                  type="number"
                  mono
                  min={0}
                  value={priceInr}
                  onChange={(e) => setPriceInr(e.target.value)}
                />
                <TextInput
                  id="cms-parts"
                  label="Components (comma-separated)"
                  type="text"
                  value={listText}
                  onChange={(e) => setListText(e.target.value)}
                  placeholder="ESP32 Board, OLED Screen, USB-C Cable"
                />
              </div>
            )}

            {activeCollection === 'events' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <SelectField
                  id="cms-evtype"
                  label="Event Type"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value as EventType)}
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t} value={t} className="bg-[#0C1017]">
                      {t}
                    </option>
                  ))}
                </SelectField>
                <TextInput
                  id="cms-start"
                  label="Start Time (ISO 8601)"
                  type="text"
                  mono
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  error={formErrors.startTime}
                />
                <TextInput
                  id="cms-end"
                  label="End Time (ISO 8601)"
                  type="text"
                  mono
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  error={formErrors.endTime}
                />
                <TextInput
                  id="cms-tz"
                  label="Time Zone"
                  type="text"
                  value={timeZone}
                  onChange={(e) => setTimeZone(e.target.value)}
                />
                <TextInput
                  id="cms-loc"
                  label="Location"
                  type="text"
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                />
                <SelectField
                  id="cms-regstat"
                  label="Registration Status"
                  value={registrationStatus}
                  onChange={(e) => setRegistrationStatus(e.target.value as RegistrationStatus)}
                >
                  <option value="open" className="bg-[#0C1017]">
                    Open
                  </option>
                  <option value="coming_soon" className="bg-[#0C1017]">
                    Coming Soon
                  </option>
                  <option value="closed" className="bg-[#0C1017]">
                    Closed
                  </option>
                </SelectField>
                <TextInput
                  id="cms-cap"
                  label="Seat Capacity"
                  type="number"
                  mono
                  min={1}
                  max={10000}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                />
              </div>
            )}

            {activeCollection !== 'announcements' && (
              <TextInput
                id="cms-img"
                label="Cover Image URL (https:// or verified /src/assets/images/ path)"
                type="text"
                mono
                maxLength={SCHEMA_LIMITS.imageUrlMax}
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                error={formErrors.imageUrl}
              />
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setShowEditor(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={saving}>
                {saving ? 'Saving to Firestore...' : editingDoc ? 'Save Changes' : 'Create Entry'}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      )}

      {/* Table Search & Status Triage Bar */}
      {items.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SearchInput
            id="cms-table-search"
            label={`Search ${activeCollection}`}
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder={`Filter ${activeCollection} by title, slug, or category...`}
            className="flex-1 max-w-md"
          />
          <SegmentedControl<'all' | ContentStatus>
            ariaLabel="Filter CMS entries by publication status"
            layoutGroupId="cms-status-filter"
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_FILTER_OPTIONS}
          />
        </div>
      )}

      {/* Records Table */}
      <SurfaceCard className="overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-slate-400">
            Loading {activeCollection} from Firestore...
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-white">
              No records in Firestore &ldquo;{activeCollection}&rdquo; yet
            </p>
            <p className="text-xs text-slate-400">
              {role === 'instructor'
                ? 'Courses assigned to your UID by an Administrator or Founder will appear here.'
                : 'Create your first draft or publish the starter catalog above.'}
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-white">No matching entries</p>
            <p className="text-xs text-slate-400">
              Clear your search query or select All statuses to inspect all records.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#0A0E15] text-xs text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-medium">Title &amp; Slug</th>
                  <th className="py-3 px-4 font-medium">Type / Category</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs sm:text-sm">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-white">{item.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="font-mono text-xs text-slate-500">{item.slug}</span>
                        <CopyButton value={item.slug} label={`slug for ${item.title}`} />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">
                      {item.category || item.eventType || 'General'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`font-mono text-xs capitalize ${
                          item.status === 'published'
                            ? 'text-cyan-400'
                            : item.status === 'draft'
                              ? 'text-amber-300'
                              : 'text-slate-500'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          aria-label={`Preview ${item.title}`}
                          onClick={() => setPreviewDoc(item)}
                          className="p-1.5 rounded-md border border-white/10 text-slate-300 hover:text-white hover:bg-white/[0.05] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => openEditForm(item)}
                        >
                          Edit
                        </Button>
                        {canPublishContent(role) && (
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(item)}
                            className="h-9 px-3 rounded-lg bg-cyan-400/15 text-cyan-300 text-xs font-medium hover:bg-cyan-400/25 transition-colors cursor-pointer"
                          >
                            {item.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                        )}
                        {canManageGlobalContent(role) && (
                          <button
                            type="button"
                            aria-label={`Delete ${item.title}`}
                            onClick={() => handleDelete(item)}
                            className="p-2 rounded-lg border border-red-500/25 text-red-300 hover:bg-red-500/15 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      <Dialog
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title ?? ''}
        kicker={
          previewDoc ? (
            <span className="font-mono text-cyan-400">
              Preview · Status: {previewDoc.status}
            </span>
          ) : undefined
        }
        maxWidthClass="max-w-xl"
      >
        {previewDoc && (
          <>
            <p className="text-sm text-slate-300 leading-relaxed">{previewDoc.description}</p>
            <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
              <span>Document ID: {previewDoc.id}</span>
              <CopyButton value={previewDoc.id} label="Document ID" />
            </div>
          </>
        )}
      </Dialog>
    </div>
  );
}
