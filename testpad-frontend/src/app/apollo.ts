import { ApolloClient, InMemoryCache, HttpLink, ApolloLink, fromPromise } from "@apollo/client";
import { onError } from "@apollo/client/link/error";
import { appConfig } from "../config/app.config";
import { apiConfig } from "../config/api.config";
import { clearAuth, setCredentials, store, type UserRole } from "./store";
import { authService } from "../services/auth.service";

const httpLink = new HttpLink({
  uri: appConfig.graphqlUrl,
  credentials: 'include' // Enable cookies for session-based auth
});

const authLink = new ApolloLink((operation, forward) => {
  const { auth } = store.getState();
  const token = auth.token;

  // Only send Authorization header if we have a valid JWT token
  // Don't send if it's the placeholder 'cookie-session' string
  if (token && token !== 'cookie-session') {
    operation.setContext({
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return forward(operation);
});

let refreshPromise: Promise<string | null> | null = null;

const refreshCookieSession = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${apiConfig.baseUrl}/auth/refresh-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include"
    });

    if (!response.ok) return false;
    const json = await response.json();
    return Boolean(json?.success);
  } catch {
    return false;
  }
};

const errorLink = onError(({ graphQLErrors, networkError, operation, forward }) => {
  const normalizedMessages = [
    ...(graphQLErrors?.map((error) => error.message?.toLowerCase()) ?? []),
    ...(((networkError as any)?.result?.errors as Array<{ message?: string }>)?.map((error) =>
      error.message?.toLowerCase()
    ) ?? [])
  ].filter(Boolean) as string[];

  const isAuthMessage = normalizedMessages.some(
    (message) =>
      message.includes("unauthorized") ||
      message.includes("jwt expired") ||
      message.includes("token expired") ||
      message.includes("access token")
  );

  const statusCode = (networkError as any)?.statusCode;
  const isAuthError = isAuthMessage || statusCode === 401 || (statusCode === 400 && isAuthMessage);

  if (!isAuthError) return;

  if (operation.operationName === "Login" || operation.operationName === "RefreshToken") {
    return;
  }

  if (!refreshPromise) {
    const { refreshToken, token } = store.getState().auth;

    // If authenticated via shared LMS cookies, refresh using cookie-based endpoint
    if (!refreshToken && token === "cookie-session") {
      refreshPromise = refreshCookieSession()
        .then((ok) => (ok ? "cookie-session" : null))
        .finally(() => {
          refreshPromise = null;
        });
    } else {
      if (!refreshToken) {
        store.dispatch(clearAuth());
        return;
      }

      refreshPromise = authService
        .refreshToken(refreshToken)
        .then((payload) => {
          if (!payload) {
            store.dispatch(clearAuth());
            return null;
          }

          const fullName = `${payload.user.firstName ?? ""} ${payload.user.lastName ?? ""}`.trim();
          const role = (payload.user.role ?? "student").toLowerCase() as UserRole;

          store.dispatch(
            setCredentials({
              user: {
                id: payload.user.id,
                name: fullName || payload.user.email,
                email: payload.user.email
              },
              role,
              token: payload.accessToken,
              refreshToken: payload.refreshToken
            })
          );

          return payload.accessToken;
        })
        .finally(() => {
          refreshPromise = null;
        });
    }
  }

  return fromPromise(refreshPromise).flatMap((newToken) => {
    if (!newToken) {
      return forward(operation);
    }

    if (newToken === "cookie-session") {
      return forward(operation);
    }

    operation.setContext(({ headers = {} }) => ({
      headers: {
        ...headers,
        Authorization: `Bearer ${newToken}`
      }
    }));

    return forward(operation);
  });
});

export const apolloClient = new ApolloClient({
  link: errorLink.concat(authLink.concat(httpLink)),
  cache: new InMemoryCache()
});
