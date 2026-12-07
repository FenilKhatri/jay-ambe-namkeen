export type RunAction = (fn: () => Promise<unknown>, done?: string) => Promise<void>;
export type PatchTicket = (body: Record<string, unknown>, done: string) => Promise<void>;
