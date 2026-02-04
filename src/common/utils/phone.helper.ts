import * as phonelib from "phonelib";

export class PhoneHelper {
  static internationalize(phone: string | null | undefined): string | null {
    if (!phone) {
      return null;
    }

    try {
      // phonelib in JS/TS usually needs a country code or it tries to parse as international
      // If it starts with +, it's already international-ish
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      const parsed = phonelib.parse(phone) as { international?: string };
      return parsed.international || phone;
    } catch {
      return phone;
    }
  }
}
