import { apiConfig } from "../config/api.config";

export interface AuthPayload {
  user: {
    id: string;
    email: string;
    rollNumber?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    role?: string | null;
  };
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data?: AuthPayload;
}

const graphqlRequest = async <T>(query: string, variables: Record<string, any>) => {
  const token = localStorage.getItem("accessToken");
  const headers: Record<string, string> = {
    "Content-Type": "application/json"
  };

  console.log('[TestPad AuthService] Sending GraphQL request', {
    url: apiConfig.graphqlUrl,
    hasToken: Boolean(token),
    variables: {
      ...variables,
      password: variables.password ? '[REDACTED]' : undefined
    }
  });

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(apiConfig.graphqlUrl, {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify({ query, variables })
  });

  console.log('[TestPad AuthService] Received HTTP response', {
    url: response.url,
    status: response.status,
    ok: response.ok
  });

  const payload = await response.json();

  console.log('[TestPad AuthService] Received GraphQL payload', payload);

  if (payload?.errors?.length) {
    const message = payload.errors[0]?.message || "Request failed";
    console.error('[TestPad AuthService] GraphQL returned errors', payload.errors);
    throw new Error(message);
  }

  return payload.data as T;
};

export const authService = {
  async login(credentials: { email: string; password: string } | string, password?: string): Promise<AuthResponse> {
    try {
      let email: string;
      let pwd: string;
      
      if (typeof credentials === 'string') {
        email = credentials;
        pwd = password || '';
      } else {
        email = credentials.email;
        pwd = credentials.password;
      }

      console.log('[TestPad AuthService] Login called', {
        email,
        graphqlUrl: apiConfig.graphqlUrl,
        hasPassword: Boolean(pwd)
      });

      const data = await graphqlRequest<{ login: AuthPayload }>(
        `mutation Login($email: String!, $password: String!) {
          login(email: $email, password: $password) {
            accessToken
            refreshToken
            user {
              id
              email
              rollNumber
              firstName
              lastName
              role
            }
          }
        }`,
        { email, password: pwd }
      );

      const payload = data.login;
      console.log('[TestPad AuthService] Login mutation succeeded', {
        userEmail: payload.user?.email,
        userRole: payload.user?.role,
        hasAccessToken: Boolean(payload.accessToken),
        hasRefreshToken: Boolean(payload.refreshToken)
      });
      
      // Store tokens
      localStorage.setItem('accessToken', payload.accessToken);
      localStorage.setItem('refreshToken', payload.refreshToken);
      
      return {
        success: true,
        data: payload
      };
    } catch (error) {
      console.error('[TestPad AuthService] Login mutation failed', error);
      return { 
        success: false, 
        message: error instanceof Error ? error.message : 'Login failed' 
      };
    }
  },

  async register(data: { firstName: string; lastName: string; email: string; password: string }): Promise<AuthResponse> {
    try {
      const result = await graphqlRequest<{ register: AuthPayload }>(
        `mutation Register($firstName: String!, $lastName: String!, $email: String!, $password: String!) {
          register(firstName: $firstName, lastName: $lastName, email: $email, password: $password) {
            accessToken
            refreshToken
            user {
              id
              email
              rollNumber
              firstName
              lastName
              role
            }
          }
        }`,
        data
      );

      const payload = result.register;
      
      // Store tokens
      localStorage.setItem('accessToken', payload.accessToken);
      localStorage.setItem('refreshToken', payload.refreshToken);
      
      return {
        success: true,
        data: payload
      };
    } catch (error) {
      return { 
        success: false, 
        message: error instanceof Error ? error.message : 'Registration failed' 
      };
    }
  },

  async refreshToken(refreshToken: string): Promise<AuthPayload | null> {
    try {
      const data = await graphqlRequest<{ refreshToken: AuthPayload }>(
        `mutation RefreshToken($refreshToken: String!) {
          refreshToken(refreshToken: $refreshToken) {
            accessToken
            refreshToken
            user {
              id
              email
              rollNumber
              firstName
              lastName
              role
            }
          }
        }`,
        { refreshToken }
      );

      return data.refreshToken;
    } catch {
      return null;
    }
  },

  async logout(): Promise<boolean> {
    const data = await graphqlRequest<{ logout: boolean }>(
      `mutation Logout {
        logout
      }`,
      {}
    );

    return data.logout;
  },

  isAuthenticated(): boolean {
    const token = localStorage.getItem("accessToken");
    return !!token;
  },

  async getCurrentUser(): Promise<AuthPayload["user"] | null> {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return null;

      const data = await graphqlRequest<{ me: AuthPayload["user"] }>(
        `query Me {
          me {
            id
            email
            rollNumber
            firstName
            lastName
            role
          }
        }`,
        {}
      );

      return data.me || null;
    } catch (error) {
      console.error("Failed to fetch current user:", error);
      return null;
    }
  }
};