/** Turns the server's "code sent" answer into times the screen can count down to. */
export const toChallenge = (response) => ({
  testCode: response.testCode ?? null,
  testCodeLabel: response.testCodeLabel ?? null,
  resendAt: Date.now() + (response.resendInSec ?? 30) * 1000,
  expiresAt: Date.now() + (response.expiresInSec ?? 300) * 1000
});

export const maskedPhone = (digits) => {
  const d = String(digits || '').replace(/\D/g, '').slice(-10);
  return `+91 ${d.slice(0, 2)}••• ••${d.slice(-3)}`;
};
