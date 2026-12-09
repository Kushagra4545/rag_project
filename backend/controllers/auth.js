import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(12).refine(value => Buffer.byteLength(value) <= 72),
});
const dummyHash = await bcrypt.hash('placeholder', 12);

export function authControllers(db, secret) {
  const session = user => ({ token: jwt.sign({}, secret, {
    subject: user.id, expiresIn: '1h', algorithm: 'HS256',
  }) });
  return {
    async register(req, res) {
      const { email, password } = credentials.parse(req.body);
      try {
        const user = await db.user.create({ data: { email, passwordHash: await bcrypt.hash(password, 12) } });
        res.status(201).json(session(user));
      } catch (error) {
        if (error.code !== 'P2002') throw error;
        res.status(409).json({ error: 'Email already registered.' });
      }
    },
    async login(req, res) {
      const { email, password } = credentials.parse(req.body);
      const user = await db.user.findUnique({ where: { email } });
      const valid = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
      if (!valid || !user) return res.status(401).json({ error: 'Invalid email or password.' });
      res.json(session(user));
    },
  };
}
