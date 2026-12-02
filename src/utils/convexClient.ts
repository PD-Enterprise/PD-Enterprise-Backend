import { ConvexHttpClient } from "convex/browser";
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType,
} from "convex/server";
import type { Bindings } from "../types";

type AnyQuery = FunctionReference<"query", "public" | "internal">;
type AnyMutation = FunctionReference<"mutation", "public" | "internal">;
type AnyAction = FunctionReference<"action", "public" | "internal">;

export type AdminConvexClient = {
  query<Query extends AnyQuery>(
    query: Query,
    ...args: FunctionArgs<Query> extends Record<string, never>
      ? [args?: Record<string, never>]
      : [args: FunctionArgs<Query>]
  ): Promise<FunctionReturnType<Query>>;
  mutation<Mutation extends AnyMutation>(
    mutation: Mutation,
    ...args: FunctionArgs<Mutation> extends Record<string, never>
      ? [args?: Record<string, never>]
      : [args: FunctionArgs<Mutation>]
  ): Promise<FunctionReturnType<Mutation>>;
  action<Action extends AnyAction>(
    action: Action,
    ...args: FunctionArgs<Action> extends Record<string, never>
      ? [args?: Record<string, never>]
      : [args: FunctionArgs<Action>]
  ): Promise<FunctionReturnType<Action>>;
};

export function getConvexClient(env: Bindings): AdminConvexClient {
  const adminKey = env.CONVEX_DEPLOYMENT || env.CONVEX_DEPLOY_KEY;
  if (!adminKey) {
    throw new Error("CONVEX_DEPLOYMENT is required for Convex admin access");
  }
  const client = new ConvexHttpClient(env.CONVEX_URL);
  (client as unknown as { setAdminAuth: (token: string) => void }).setAdminAuth(
    adminKey,
  );
  return client as unknown as AdminConvexClient;
}
