import { Body, Head, Html, Preview } from 'react-email';

// Email 1 of the manual checkout-recovery sequence -- built and approved
// section by section in chat before being ported here. Sent one lead at a
// time via sendCheckoutRecovery1Email (recovery-email-actions.ts), from
// Chima's own address, not the no-reply one the receipt emails use.
export interface CheckoutRecovery1EmailProps {
  firstName: string;
  continueUrl: string;
}

export function CheckoutRecovery1Email({
  firstName,
  continueUrl,
}: CheckoutRecovery1EmailProps) {
  return (
    <Html>
      <Head />
      <Preview>{firstName}, what changed your mind?</Preview>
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
                        {firstName}, hey!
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
                        Quick one. You got close to grabbing your AI-powered Mini Export
                        Dollar System bundle.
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
                        And I want to make sure everything it comes with is still fresh in
                        your mind.
                      </td>
                    </tr>

                    <tr>
                      <td align="center" style={{ padding: '28px 32px 4px 32px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            backgroundColor: '#eaf5ee',
                            color: '#1b6b44',
                            fontSize: 11,
                            fontWeight: 'bold',
                            letterSpacing: 1,
                            textTransform: 'uppercase',
                            padding: '6px 14px',
                            borderRadius: 999,
                          }}
                        >
                          Here&rsquo;s what&rsquo;s waiting for you
                        </span>
                      </td>
                    </tr>

                    <Feature
                      icon="📄"
                      title="Simple PDF Guide"
                      body="The science of mini export, broken down step by step: sourcing, pricing, shipping, and getting paid in dollars. No guesswork. No trial and error. Just a path you can actually follow."
                    />

                    <Feature
                      icon="💬"
                      title="Your Personal AI Export Mentor"
                      body="Never stay stuck. Whenever you're unsure what to do next, your mentor gives you direction built around exactly where you are, not generic advice."
                    />

                    <Feature
                      icon="🌍"
                      title="850+ International Buyers"
                      body="Restaurants and stores abroad, ready to buy your product. Skip the months of cold searching."
                    />

                    <Feature
                      icon="🌾"
                      title="700+ Local Suppliers &amp; Farmers"
                      body="Source quality products fast, without hunting for reliable suppliers on your own."
                    />

                    <Feature
                      icon="🚚"
                      title="60+ Logistics &amp; Shipping Contacts"
                      body="Packaging, freight, customs, shipping. Handled for you."
                    />

                    <tr>
                      <td style={{ padding: '28px 0 0 0' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- raw <img> is what Resend/react-email actually sends, next/image doesn't apply here */}
                        <img
                          src="https://aipoweredminiexportdollarsystem.online/_next/image?url=%2Fassets%2Ffull-bundle-marked-bonus.jpg&w=1080&q=75"
                          width={600}
                          alt="The full AI-powered Mini Export Dollar System bundle"
                          style={{
                            display: 'block',
                            width: '100%',
                            maxWidth: 600,
                            height: 'auto',
                          }}
                        />
                      </td>
                    </tr>

                    {/* A real <hr> makes Gmail collapse everything after it
                        behind a "Show trimmed content" toggle -- a bordered
                        div reads the same without triggering that. */}
                    <tr>
                      <td style={{ padding: '28px 32px 0 32px' }}>
                        <div style={{ borderTop: '1px solid #edf1ee' }} />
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
                        {firstName}, that&apos;s everything, still here.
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
                        But not at this price forever. The more people join, the more
                        likely the price goes up soon.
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
                        The sooner you&apos;re in, the less you pay for the exact same
                        system.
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
                        If you go in and it&apos;s not for you, you&apos;re covered.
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
                        Read the guide. Message one contact. Ask your AI mentor 10 real
                        questions.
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
                        Do that in your first 3 months. If you&apos;ve put in the work and
                        still haven&apos;t made your first export, email me directly.
                        Every naira back. No argument.
                      </td>
                    </tr>
                    <tr>
                      <td
                        style={{
                          padding: '12px 32px 0 32px',
                          fontSize: 13,
                          lineHeight: '20px',
                          color: '#8a9089',
                          fontStyle: 'italic',
                        }}
                      >
                        P.S. This guarantee is for your Simple PDF Guide purchase (that
                        comes with the AI mentor free trial and contacts). AI mentor plan
                        upgrades are prepaid and non-refundable, since every mentor
                        conversation carries a real cost on our end.
                      </td>
                    </tr>

                    <tr>
                      <td
                        style={{
                          padding: '24px 32px 0 32px',
                          fontSize: 16,
                          lineHeight: '26px',
                          color: '#23272b',
                          fontWeight: 'bold',
                        }}
                      >
                        {firstName}, lock in today&apos;s price before it moves.
                      </td>
                    </tr>

                    <tr>
                      <td align="center" style={{ padding: '24px 32px 32px 32px' }}>
                        <table
                          role="presentation"
                          cellPadding={0}
                          cellSpacing={0}
                          border={0}
                        >
                          <tbody>
                            <tr>
                              <td
                                align="center"
                                style={{ backgroundColor: '#1b6b44', borderRadius: 8 }}
                              >
                                <a
                                  href={continueUrl}
                                  style={{
                                    display: 'inline-block',
                                    padding: '14px 28px',
                                    fontSize: 15,
                                    fontWeight: 'bold',
                                    color: '#ffffff',
                                    textDecoration: 'none',
                                  }}
                                >
                                  Continue {firstName}&apos;s Order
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
                        <p
                          style={{ margin: '0 0 12px 0', fontSize: 12, color: '#555b61' }}
                        >
                          <a
                            href="https://www.facebook.com/profile.php?id=61596637042361"
                            style={{ color: '#1b6b44', textDecoration: 'none' }}
                          >
                            Reach out on Facebook
                          </a>
                        </p>
                        <p
                          style={{ margin: '0 0 6px 0', fontSize: 12, color: '#555b61' }}
                        >
                          <a
                            href="https://aipoweredminiexportdollarsystem.online"
                            style={{ color: '#1b6b44', textDecoration: 'none' }}
                          >
                            aipoweredminiexportdollarsystem.online
                          </a>
                        </p>
                        <p
                          style={{ margin: '0 0 6px 0', fontSize: 12, color: '#555b61' }}
                        >
                          +234 811 126 8763 &middot;{' '}
                          <a
                            href="mailto:chima@aipoweredminiexportdollarsystem.online"
                            style={{ color: '#1b6b44', textDecoration: 'none' }}
                          >
                            chima@aipoweredminiexportdollarsystem.online
                          </a>
                        </p>
                        <p
                          style={{ margin: '12px 0 0 0', fontSize: 12, color: '#8a9089' }}
                        >
                          You&apos;re receiving this because you started an order with the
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

function Feature({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <tr>
      <td style={{ padding: '24px 32px 0 32px' }}>
        <table
          role="presentation"
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          border={0}
        >
          <tbody>
            <tr>
              <td width={48} valign="top" style={{ paddingRight: 16 }}>
                <table
                  role="presentation"
                  width={48}
                  cellPadding={0}
                  cellSpacing={0}
                  border={0}
                  style={{ backgroundColor: '#eaf5ee', borderRadius: '50%', height: 48 }}
                >
                  <tbody>
                    <tr>
                      <td align="center" valign="middle" style={{ fontSize: 22 }}>
                        {icon}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td valign="top">
                <p
                  style={{
                    margin: '0 0 4px 0',
                    fontSize: 16,
                    fontWeight: 'bold',
                    color: '#23272b',
                  }}
                >
                  {title}
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: 14,
                    lineHeight: '22px',
                    color: '#555b61',
                  }}
                >
                  {body}
                </p>
              </td>
            </tr>
          </tbody>
        </table>
      </td>
    </tr>
  );
}
