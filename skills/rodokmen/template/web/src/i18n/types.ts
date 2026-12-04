// A catalogue entry is plain text, or plural forms keyed by Intl.PluralRules category.
// Czech needs one / few / many / other (1 předek, 2 předci, 1,5 předka, 5 předků); English one / other.
// Placeholders: {name} etc. are filled by t(key, vars); {n} in plural forms is the formatted count.
export type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export type Entry = string | Plural;
