export interface HandleLikeUser {
  username?: string | null;
  githubUsername?: string | null;
  name?: string | null;
  email?: string | null;
}

export function getUserHandle(user: HandleLikeUser): string {
  return (
    user.username?.trim() ||
    user.githubUsername?.trim() ||
    user.email?.split("@")[0] ||
    "kullanici"
  );
}

export function getUserDisplayName(user: HandleLikeUser): string {
  return user.name?.trim() || getUserHandle(user);
}

export function getUserInitials(user: HandleLikeUser, length = 2): string {
  const source = user.name?.trim() || getUserHandle(user);
  return source.slice(0, length).toUpperCase();
}
