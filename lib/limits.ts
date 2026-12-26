// Every limit of the site in one place. README.md says why they are what they are.
// A person is a signed random id, handed out after an invisible bot check. A network is an IP address (IPv6: a /56, one home).
// Whole schools and mobile carriers sit behind one IPv4 address, so a network gets more room than a person.
export const LIMITS = {
  chat: {
    person: { hour: 10, day: 30 },
    network: { hour: 40, day: 150 },
    site: { day: 1_000 },
    /** characters in one question */
    question: 500,
  },
  vote: {
    /** one ballot per person and episode; this is how often it may be moved */
    changes: 10,
    /** new ballots for one episode */
    network: { hour: 25, day: 60 },
  },
  /** hours until the bot check runs again */
  pass: 6,
} as const;
