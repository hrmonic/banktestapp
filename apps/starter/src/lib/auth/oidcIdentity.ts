import type { AuthUser } from './authTypes';
import { getPermissionsForProfile } from '../security/profilePermissions';

/** roles (au pluriel) n'est pas une source de permissions BankUI. */
export function mapOidcIdentity(
  claims: Record<string, unknown>
): AuthUser | null {
  const { sub, role, profile, name, preferred_username } = claims;
  const profileId = role ?? profile;
  if (
    typeof sub !== 'string' ||
    sub.trim() === '' ||
    (role != null && profile != null && role !== profile) ||
    typeof profileId !== 'string' ||
    profileId !== profileId.trim() ||
    getPermissionsForProfile(profileId).length === 0
  ) {
    return null;
  }
  const displayName = [name, preferred_username, sub].find(
    (part): part is string => typeof part === 'string' && part.trim() !== ''
  );
  return { name: displayName ?? sub, profile: profileId, roles: [] };
}
