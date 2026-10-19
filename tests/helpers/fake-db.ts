// A stand-in for the Supabase service-role client that records every query, so tests can assert on
// *what was asked* (which table, which filters) without a network or a database.

export type Op = 'select' | 'insert' | 'update' | 'delete' | 'upsert';

export interface Call {
  table: string;
  op: Op;
  /** Every filter applied, e.g. ['eq', 'user_id', 'u1'] or ['in', 'id', [...]]. */
  filters: Array<[string, ...unknown[]]>;
  payload?: unknown;
  terminal?: 'single' | 'maybeSingle';
}

export interface Reply {
  data?: unknown;
  error?: { message: string; code?: string } | null;
  count?: number | null;
}

export interface RpcCall {
  name: string;
  args: Record<string, unknown>;
}

const FILTERS = new Set(['eq', 'neq', 'in', 'is', 'or', 'gt', 'gte', 'lt', 'lte', 'like', 'ilike', 'contains']);
const WRITES = new Set<Op>(['insert', 'update', 'delete', 'upsert']);

export function createFakeDb(
  respond: (call: Call) => Reply = () => ({ data: [] }),
  respondRpc: (call: RpcCall) => Reply = () => ({ data: null })
) {
  const calls: Call[] = [];
  const rpcCalls: RpcCall[] = [];

  const finish = (call: Call, reply: Reply) => {
    let data = reply.data ?? null;
    if ((call.terminal === 'single' || call.terminal === 'maybeSingle') && Array.isArray(data)) data = data[0] ?? null;
    return { data, error: reply.error ?? null, count: reply.count ?? null };
  };

  const client = {
    from(table: string) {
      const call: Call = { table, op: 'select', filters: [] };
      let opSet = false;
      const builder: Record<string, unknown> = new Proxy(
        {},
        {
          get(_t, prop: string) {
            if (prop === 'then') {
              return (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => {
                calls.push(call);
                return Promise.resolve(respond(call)).then((r) => finish(call, r)).then(resolve, reject);
              };
            }
            return (...args: unknown[]) => {
              if (prop === 'select' || WRITES.has(prop as Op)) {
                // `.insert(x).select()` is still an insert; select only names the operation when nothing else did.
                if (WRITES.has(prop as Op)) {
                  call.op = prop as Op;
                  call.payload = args[0];
                  opSet = true;
                } else if (!opSet) {
                  call.op = 'select';
                }
              } else if (FILTERS.has(prop)) {
                call.filters.push([prop, ...args]);
              } else if (prop === 'single' || prop === 'maybeSingle') {
                call.terminal = prop;
              }
              return builder;
            };
          },
        }
      );
      return builder;
    },

    rpc(name: string, args: Record<string, unknown> = {}) {
      const call: RpcCall = { name, args };
      rpcCalls.push(call);
      const reply = respondRpc(call);
      return Promise.resolve({ data: reply.data ?? null, error: reply.error ?? null });
    },

    storage: {
      from: () => ({
        remove: async () => ({ data: [], error: null }),
        download: async () => ({ data: null, error: { message: 'not found' } }),
        upload: async () => ({ data: {}, error: null }),
      }),
    },
  };

  return {
    client,
    calls,
    rpcCalls,
    /** All calls of one kind on one table. */
    on: (table: string, op?: Op) => calls.filter((c) => c.table === table && (!op || c.op === op)),
    writes: () => calls.filter((c) => c.op !== 'select'),
  };
}

export type FakeDb = ReturnType<typeof createFakeDb>;

/** True when the call was restricted to this user (the check every service-role query needs). */
export const scopedTo = (call: Call, userId: string) =>
  call.filters.some(([f, col, val]) => f === 'eq' && col === 'user_id' && val === userId);
