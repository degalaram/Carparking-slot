const REGISTERED_USERS_KEY = 'parkSlotRegisteredUsers';

export const getRegisteredUsers = () => {
  try {
    const users = JSON.parse(localStorage.getItem(REGISTERED_USERS_KEY) || '[]');
    return Array.isArray(users) ? users : [];
  } catch {
    return [];
  }
};

export const findRegisteredUser = (email) => {
  const normalizedEmail = email?.trim().toLowerCase();
  return getRegisteredUsers().find(
    (user) => user.email?.trim().toLowerCase() === normalizedEmail
  );
};

export const saveRegisteredUser = (user) => {
  const users = getRegisteredUsers().filter(
    (existingUser) => existingUser.email?.trim().toLowerCase() !== user.email.trim().toLowerCase()
  );

  localStorage.setItem(
    REGISTERED_USERS_KEY,
    JSON.stringify([...users, user])
  );
};