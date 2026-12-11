export interface PublicUser { id: string; name: string; email: string; role: "user" | "admin"; }
export interface AuthResponse { token: string; user: PublicUser; }
