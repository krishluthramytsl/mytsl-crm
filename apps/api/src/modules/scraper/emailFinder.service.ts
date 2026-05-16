import net from 'net';
import dns from 'dns/promises';

const PATTERNS = (first: string, last: string, domain: string) => [
  `${first}@${domain}`,
  `${last}@${domain}`,
  `${first}.${last}@${domain}`,
  `${first[0]}${last}@${domain}`,
  `${first}${last}@${domain}`,
  `${first}${last[0]}@${domain}`,
  `${first[0]}.${last}@${domain}`,
];

async function getMxServer(domain: string): Promise<string | null> {
  try {
    const addresses = await dns.resolveMx(domain);
    addresses.sort((a, b) => a.priority - b.priority);
    return addresses[0]?.exchange ?? null;
  } catch {
    return null;
  }
}

async function verifyEmailSmtp(email: string, mxServer: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection(25, mxServer);
    let step = 0;
    let verified = false;

    socket.setTimeout(5000);
    socket.on('timeout', () => { socket.destroy(); resolve(false); });
    socket.on('error', () => resolve(false));

    socket.on('data', (data) => {
      const response = data.toString();
      if (step === 0 && response.startsWith('220')) {
        socket.write(`EHLO check.bdcrm.com\r\n`);
        step = 1;
      } else if (step === 1 && response.includes('250')) {
        socket.write(`MAIL FROM:<check@bdcrm.com>\r\n`);
        step = 2;
      } else if (step === 2 && response.includes('250')) {
        socket.write(`RCPT TO:<${email}>\r\n`);
        step = 3;
      } else if (step === 3) {
        verified = response.startsWith('250');
        socket.write('QUIT\r\n');
        socket.destroy();
        resolve(verified);
      }
    });
  });
}

export interface EmailFinderResult {
  email: string | null;
  verified: boolean;
  confidence: number;
  allTried: string[];
}

export async function findEmail(
  firstName: string,
  lastName: string,
  domain: string
): Promise<EmailFinderResult> {
  const first = firstName.toLowerCase().trim();
  const last = lastName.toLowerCase().trim();
  const candidates = PATTERNS(first, last, domain);

  const mxServer = await getMxServer(domain);

  if (!mxServer) {
    return { email: candidates[0] ?? null, verified: false, confidence: 0.3, allTried: candidates };
  }

  for (const email of candidates) {
    try {
      const valid = await verifyEmailSmtp(email, mxServer);
      if (valid) return { email, verified: true, confidence: 0.9, allTried: candidates };
    } catch {
      // continue
    }
  }

  // Fallback to most likely pattern unverified
  return { email: candidates[0] ?? null, verified: false, confidence: 0.4, allTried: candidates };
}
