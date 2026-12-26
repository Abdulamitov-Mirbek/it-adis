/**
 * Single source of truth for the school's public contact details.
 *
 * The display strings also live in messages/*.json so each locale can format
 * them (and so the labels around them translate), but the values used to build
 * mailto:/tel: hrefs and map links belong here — they must never differ
 * between languages.
 */
export const CONTACT_EMAIL = "info@itadis.kg";

/** Human-readable phone number. */
export const CONTACT_PHONE = "+996 558 553 177";

/** Same number without spaces, for tel: links. */
export const CONTACT_PHONE_HREF = "+996558553177";

/** Social profiles. Only the ones that actually exist are listed. */
export const SOCIAL_INSTAGRAM = "https://www.instagram.com/it.adis/";
