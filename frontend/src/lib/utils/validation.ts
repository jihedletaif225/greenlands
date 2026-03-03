
// src/utils/validation.ts
export const isValidTunisianPhoneNumber = (phone: string): boolean => {
  const tunisianRegex = /^\+216(2|4|5|7|9)\d{7}$/;
  return tunisianRegex.test(phone);
};