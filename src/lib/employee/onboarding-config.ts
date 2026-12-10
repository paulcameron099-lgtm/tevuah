export const EMPLOYEE_ONBOARDING_CONFIG = {
  invitationValidityMinutes: 60,

  session: {
    validityMinutes: 60,
    cookieName: "tevuah_employee_onboarding",
  },

  photograph: {
    bucket: "staff-onboarding-photographs",
    maxFileSize: 5 * 1024 * 1024,
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
    ],
  },

  emergencyContact: {
    maxNameLength: 150,
    maxRelationshipLength: 80,
    maxPhoneLength: 40,
    maxEmailLength: 254,
  },

  routes: {
    onboarding: "/employee/onboarding",
    submit: "/api/employee/onboarding",
  },

  messages: {
    invalidInvitation:
      "This onboarding invitation is invalid or has expired. Please contact the company.",

    sessionExpired:
      "Your onboarding access has expired. Please reopen your invitation email.",

    submissionSuccessful:
      "Your onboarding information has been submitted successfully.",

    unexpectedError:
      "Something went wrong. Please try again later.",

    invalidPhotographType:
      "Please select a JPEG, PNG or WebP photograph.",

    invalidPhotographSize:
      "Your photograph must not exceed 5 MB.",
  },
} as const;