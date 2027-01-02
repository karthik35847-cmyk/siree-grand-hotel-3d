import { useState } from 'react';
import { Phone, Mail, MapPin, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { HOTEL_INFO } from '../../data/hotelData';
import { api } from '../../services/api';

export function ContactSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Room & Tariff Enquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.submitEnquiry({ name, email, phone, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full border border-[#F3EDE2]/18 bg-[#121110] px-4 py-3 text-sm text-[#F3EDE2] placeholder:text-[#7c7469] focus:border-[#C9A96E] focus:outline-none transition-colors';

  return (
    <section
      id="contact"
      className="border-t border-[#C9A96E]/12 bg-[#161412] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.32em] text-[#C9A96E]">
              <span className="h-px w-8 bg-[#C9A96E]/70" aria-hidden="true" />
              Contact
            </p>
            <h2 className="mt-4 font-display text-4xl font-normal tracking-[0.03em] text-[#F3EDE2] sm:text-5xl">
              Enquiries & Direct Assistance
            </h2>
            <p className="mt-5 text-sm font-light leading-7 text-[#A49A8C]">
              Direct contact channels are withheld until verified by Siree Grand Hotel. Enquiries
              submitted through this form are stored securely for the protected Admin Dashboard.
            </p>

            <div className="mt-9 space-y-6 border-t border-[#C9A96E]/18 pt-8 text-sm">
              <div className="flex items-start gap-4">
                <Phone className="mt-1 h-4 w-4 shrink-0 text-[#C9A96E]" />
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#A49A8C]">Telephone</p>
                  <p className="mt-1 text-[#DFD6C7]">{HOTEL_INFO.phonePlaceholder}</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <Mail className="mt-1 h-4 w-4 shrink-0 text-[#C9A96E]" />
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#A49A8C]">Email</p>
                  <p className="mt-1 text-[#DFD6C7]">{HOTEL_INFO.emailPlaceholder}</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#C9A96E]" />
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#A49A8C]">Address</p>
                  <p className="mt-1 text-[#F3EDE2]">{HOTEL_INFO.fullAreaLabel}</p>
                  <p className="mt-0.5 text-xs text-[#A49A8C]">{HOTEL_INFO.streetAddressPlaceholder}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="border border-[#C9A96E]/18 bg-[#1b1816] p-6 sm:p-10">
              {sent ? (
                <div className="py-10 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-[#C9A96E]" />
                  <h3 className="mt-4 font-display text-3xl text-[#F3EDE2]">Enquiry Saved</h3>
                  <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-[#A49A8C]">
                    Thank you for reaching out. Your enquiry has been logged securely in the Admin
                    Enquiry inbox pending owner verification.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="mt-6 border border-[#C9A96E]/50 px-6 py-2.5 text-xs uppercase tracking-[0.2em] text-[#E2C997] hover:bg-[#C9A96E] hover:text-[#121110] cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                        Name *
                      </label>
                      <input
                        id="contact-name"
                        required
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                        Email *
                      </label>
                      <input
                        id="contact-email"
                        required
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-phone" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                        Phone (Optional)
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 ..."
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-subject" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                        Subject
                      </label>
                      <input
                        id="contact-subject"
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Write your question or enquiry..."
                      className={inputCls}
                    />
                  </div>

                  {error && (
                    <div className="flex items-start gap-2.5 border border-red-400/35 bg-red-950/35 p-3 text-xs text-red-200" role="alert">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    id="contact-submit-btn"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 bg-[#C9A96E] px-7 py-4 text-xs font-medium uppercase tracking-[0.22em] text-[#121110] transition-colors hover:bg-[#E2C997] disabled:opacity-60 sm:w-auto cursor-pointer"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Send Enquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
