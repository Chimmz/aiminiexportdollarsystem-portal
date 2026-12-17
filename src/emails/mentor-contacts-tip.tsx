import { Body, Head, Html, Preview } from 'react-email';

// A one-off "did you know" tip email for existing members -- not part of
// the checkout-recovery sequence (that's checkout-recovery-1.tsx, sent to
// leads). This is sent to already-paid users one at a time via
// sendMentorContactsTipEmail (mentor-contacts-tip-email-actions.ts).
export interface MentorContactsTipEmailProps {
  firstName: string;
  mentorUrl: string;
}

export function MentorContactsTipEmail({ firstName, mentorUrl }: MentorContactsTipEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Your AI mentor can hand you real contacts, {firstName}</Preview>
      <Body
        style={{
          margin: 0,
          padding: 0,
          backgroundColor: '#eaf5ee',
          fontFamily: 'Arial, Helvetica, sans-serif',
        }}
      >
        <table
          role="presentation"
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          border={0}
          style={{ backgroundColor: '#eaf5ee' }}
        >
          <tbody>
            <tr>
              <td align="center" style={{ padding: '32px 16px' }}>
                <table
                  role="presentation"
                  width={600}
                  cellPadding={0}
                  cellSpacing={0}
                  border={0}
                  style={{
                    maxWidth: 600,
                    width: '100%',
                    backgroundColor: '#ffffff',
                    borderRadius: 12,
                    overflow: 'hidden',
                  }}
                >
                  <tbody>
                    <tr>
                      <td align="center" style={{ padding: '32px 32px 0 32px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            fontSize: 12,
                            fontWeight: 'bold',
                            letterSpacing: 1.5,
                            color: '#1b6b44',
                            textTransform: 'uppercase',
                          }}
                        >
                          AI-Powered Mini Export Dollar System
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td
                        style={{
                          padding: '20px 32px 0 32px',
                          fontSize: 16,
                          lineHeight: '26px',
                          color: '#23272b',
                        }}
                      >
                        {firstName}, hey.
                      </td>
                    </tr>
                    <tr>
                      <td
                        style={{
                          padding: '16px 32px 0 32px',
                          fontSize: 16,
                          lineHeight: '26px',
                          color: '#23272b',
                        }}
                      >
                        First off, thank you for trusting us with your export journey.
                      </td>
                    </tr>
                    <tr>
                      <td
                        style={{
                          padding: '12px 32px 0 32px',
                          fontSize: 16,
                          lineHeight: '26px',
                          color: '#23272b',
                        }}
                      >
                        We&apos;re glad to have you in the system.
                      </td>
                    </tr>

                    <tr>
                      <td
                        style={{
                          padding: '24px 32px 0 32px',
                          fontSize: 16,
                          lineHeight: '26px',
                          color: '#23272b',
                        }}
                      >
                        Now, quick tip.
                      </td>
                    </tr>
                    <tr>
                      <td
                        style={{
                          padding: '12px 32px 0 32px',
                          fontSize: 16,
                          lineHeight: '26px',
                          color: '#23272b',
                        }}
                      >
                        Your AI mentor isn&apos;t just for questions.
                      </td>
                    </tr>
                    <tr>
                      <td
                        style={{
                          padding: '12px 32px 0 32px',
                          fontSize: 16,
                          lineHeight: '26px',
                          color: '#23272b',
                        }}
                      >
                        It can also hand you real contacts, straight from the system&apos;s
                        database.
                      </td>
                    </tr>
                    <tr>
                      <td
                        style={{
                          padding: '12px 32px 0 32px',
                          fontSize: 16,
                          lineHeight: '26px',
                          color: '#23272b',
                        }}
                      >
                        Buyers abroad ready to purchase. Local suppliers and farmers.
                        Logistics and shipping contacts.
                      </td>
                    </tr>
                    <tr>
                      <td
                        style={{
                          padding: '12px 32px 0 32px',
                          fontSize: 16,
                          lineHeight: '26px',
                          color: '#23272b',
                        }}
                      >
                        All you have to do is ask for them directly.
                      </td>
                    </tr>

                    <tr>
                      <td
                        style={{
                          padding: '20px 32px 0 32px',
                          fontSize: 16,
                          lineHeight: '26px',
                          color: '#23272b',
                        }}
                      >
                        Try something like:
                      </td>
                    </tr>

                    <PromptExample text="Give me 5 buyer contacts for [your product]" />
                    <PromptExample text="Show me suppliers for [your product] in Nigeria" />
                    <PromptExample text="I need a logistics contact to help ship to [country]" />

                    <tr>
                      <td
                        style={{
                          padding: '16px 32px 0 32px',
                          fontSize: 16,
                          lineHeight: '26px',
                          color: '#23272b',
                        }}
                      >
                        The more specific you are, the better the contacts it gives you.
                      </td>
                    </tr>

                    <tr>
                      <td align="center" style={{ padding: '28px 32px 32px 32px' }}>
                        <table role="presentation" cellPadding={0} cellSpacing={0} border={0}>
                          <tbody>
                            <tr>
                              <td
                                align="center"
                                style={{ backgroundColor: '#1b6b44', borderRadius: 8 }}
                              >
                                <a
                                  href={mentorUrl}
                                  style={{
                                    display: 'inline-block',
                                    padding: '14px 28px',
                                    fontSize: 15,
                                    fontWeight: 'bold',
                                    color: '#ffffff',
                                    textDecoration: 'none',
                                  }}
                                >
                                  Go Try It Now
                                </a>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>

                    <tr>
                      <td
                        style={{
                          padding: '0 32px 32px 32px',
                          fontSize: 15,
                          lineHeight: '24px',
                          color: '#23272b',
                        }}
                      >
                        Chima
                        <br />
                        Founder, The AI-powered Mini Export Dollar System
                      </td>
                    </tr>

                    <tr>
                      <td
                        align="center"
                        style={{ backgroundColor: '#f3f4f5', padding: '28px 32px' }}
                      >
                        <p style={{ margin: '0 0 12px 0', fontSize: 12, color: '#555b61' }}>
                          <a
                            href="https://www.facebook.com/profile.php?id=61596637042361"
                            style={{ color: '#1b6b44', textDecoration: 'none' }}
                          >
                            Reach out on Facebook
                          </a>
                        </p>
                        <p style={{ margin: '0 0 6px 0', fontSize: 12, color: '#555b61' }}>
                          <a
                            href="https://aipoweredminiexportdollarsystem.online"
                            style={{ color: '#1b6b44', textDecoration: 'none' }}
                          >
                            aipoweredminiexportdollarsystem.online
                          </a>
                        </p>
                        <p style={{ margin: '0 0 6px 0', fontSize: 12, color: '#555b61' }}>
                          +234 811 126 8763 &middot;{' '}
                          <a
                            href="mailto:chima@aipoweredminiexportdollarsystem.online"
                            style={{ color: '#1b6b44', textDecoration: 'none' }}
                          >
                            chima@aipoweredminiexportdollarsystem.online
                          </a>
                        </p>
                        <p style={{ margin: '12px 0 0 0', fontSize: 12, color: '#8a9089' }}>
                          You&apos;re receiving this because you&apos;re a member of the
                          AI-powered Mini Export Dollar System.
                        </p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </Body>
    </Html>
  );
}

function PromptExample({ text }: { text: string }) {
  return (
    <tr>
      <td style={{ padding: '10px 32px 0 32px' }}>
        <table
          role="presentation"
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          border={0}
          style={{ backgroundColor: '#eaf5ee', borderRadius: 8 }}
        >
          <tbody>
            <tr>
              <td
                style={{
                  padding: '10px 14px',
                  fontSize: 14,
                  lineHeight: '20px',
                  color: '#1b6b44',
                  fontStyle: 'italic',
                }}
              >
                &ldquo;{text}&rdquo;
              </td>
            </tr>
          </tbody>
        </table>
      </td>
    </tr>
  );
}
