import type { Reply, RpcCall } from './fake-db';

type Override = Reply | ((call: RpcCall) => Reply);

/** RPC replies for a healthy database: everything allowed, nothing used yet. Override per function name. */
export const okRpc =
  (overrides: Partial<Record<string, Override>> = {}) =>
  (call: RpcCall): Reply => {
    const o = overrides[call.name];
    if (o) return typeof o === 'function' ? o(call) : o;
    switch (call.name) {
      case 'check_rate_limit':
        return { data: true };
      case 'acquire_run':
        return { data: 'lease-1' };
      case 'get_usage':
        return { data: [{ user_tokens: 0, total_tokens: 0 }] };
      default:
        return { data: null };
    }
  };
