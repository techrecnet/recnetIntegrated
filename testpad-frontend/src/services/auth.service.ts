import { appConfig } from "../config/app.config";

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
  const response = await fetch(appConfig.graphqlUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ query, variables })
  });

  const payload = await response.json();

  if (payload?.errors?.length) {
    const message = payload.errors[0]?.message || "Request failed";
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