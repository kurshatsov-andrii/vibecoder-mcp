export default function handler(_req: unknown, res: { setHeader: (name: string, value: string) => void; status: (code: number) => { send: (body: string) => void } }) {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300");
  res.status(200).send("HfJI24RD7bp_OBWqvkJQCMcONPLxyeH9Qrr8DAYfdtU");
}
