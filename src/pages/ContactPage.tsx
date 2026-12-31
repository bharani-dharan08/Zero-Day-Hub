import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Layout } from '../components/Layout';
import { PageHeader } from '../components/ui/PageHeader';
import { SurfaceCard } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { SelectField, TextAreaField, TextInput } from '../components/ui/FormField';
import { CopyButton, StatusAlert } from '../components/ui/FeedbackStates';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { submitContactInquiry } from '../services/firestoreService';
import type { ContactTopic } from '../types/models';
import { SCHEMA_LIMITS, validateContactForm } from '../utils/validation';

const TOPICS: ContactTopic[] = [
  'General Support',
  'Courses & Curriculum',
  'Hardware Kits',
  'Workshops & Hackathons',
  'Institution / Mentorship',
];

export function ContactPage() {
  useDocumentMeta(
    'Contact & Support – Zero Day Hub',
    'Reach the Zero Day Hub team regarding courses, hardware kit availability, institutional workshops, hackathons, or account support.'
  );

  const [searchParams] = useSearchParams();
  const initialTopicParam = searchParams.get('topic') || '';
  const initialItem = searchParams.get('item') || '';
  const matchedTopic = TOPICS.includes(initialTopicParam as ContactTopic)
    ? (initialTopicParam as ContactTopic)
    : 'General Support';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<ContactTopic>(matchedTopic);
  const [message, setMessage] = useState(
    initialItem ? `I would like more information about: ${initialItem}\n\n` : ''
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const validation = validateContactForm({ name, email, topic, message });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const id = await submitContactInquiry({ name, email, topic, message });
      setSubmittedId(id);
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setSubmitError(
        'Could not save your inquiry to Firestore right now. Please try again shortly.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Layout>
      <PageHeader
        kicker="Contact & Support"
        title="Talk to the Zero Day Hub team"
        description="Submit questions about course cohorts, hardware lab kit specifications, campus workshops, or mentor collaboration. Inquiries are stored securely in Firestore and visible only to authorized staff, founders, and administrators."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="lg:col-span-5 space-y-6">
            <SurfaceCard className="p-6 space-y-3 text-sm">
              <h2 className="font-display text-base font-semibold text-white">What happens next</h2>
              <ul className="space-y-2.5 text-xs text-slate-400 leading-relaxed list-disc pl-4">
                <li>Your inquiry is logged directly in our operations queue with a reference ID.</li>
                <li>
                  No automated email responder is active in Phase 1; our team reviews submissions
                  from the protected Operations Dashboard.
                </li>
                <li>
                  Never share passwords, OTP codes, or payment card details through support forms.
                </li>
              </ul>
            </SurfaceCard>
          </div>

          <div className="lg:col-span-7">
            <SurfaceCard className="p-6 sm:p-8">
              {submittedId ? (
                <div className="space-y-5 py-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-7 h-7 text-cyan-400 shrink-0" aria-hidden="true" />
                    <h2 className="font-display text-xl font-semibold text-white">
                      Inquiry received
                    </h2>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Your message has been recorded in Firestore for review by our team. Save the
                    reference ID below for follow-up.
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-[#080B10] border border-white/[0.08]">
                    <div>
                      <p className="text-[11px] text-slate-500">Reference ID</p>
                      <p className="font-mono text-xs sm:text-sm text-cyan-300">{submittedId}</p>
                    </div>
                    <CopyButton value={submittedId} label="reference ID" />
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => setSubmittedId(null)}>
                    Send Another Inquiry
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <TextInput
                      id="contact-name"
                      label="Full Name"
                      type="text"
                      required
                      maxLength={SCHEMA_LIMITS.contactNameMax}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Priya Nair"
                      error={errors.name}
                    />

                    <TextInput
                      id="contact-email"
                      label="Email Address"
                      type="email"
                      required
                      maxLength={SCHEMA_LIMITS.emailMax}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      error={errors.email}
                    />
                  </div>

                  <SelectField
                    id="contact-topic"
                    label="Topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value as ContactTopic)}
                    error={errors.topic}
                  >
                    {TOPICS.map((item) => (
                      <option key={item} value={item} className="bg-[#0C1017]">
                        {item}
                      </option>
                    ))}
                  </SelectField>

                  <TextAreaField
                    id="contact-message"
                    label="Message"
                    rows={5}
                    required
                    maxLength={SCHEMA_LIMITS.contactMessageMax}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share details about your learning goals, kit inquiry, or workshop request..."
                    error={errors.message}
                    rightSlot={
                      <span className="text-xs font-mono text-slate-500 tabular-nums">
                        {message.length}/{SCHEMA_LIMITS.contactMessageMax}
                      </span>
                    }
                  />

                  {submitError && <StatusAlert tone="error">{submitError}</StatusAlert>}

                  <Button type="submit" loading={submitting} className="w-full sm:w-auto">
                    {submitting ? 'Submitting Inquiry...' : 'Submit Inquiry'}
                  </Button>
                </form>
              )}
            </SurfaceCard>
          </div>
        </div>
      </div>
    </Layout>
  );
}
