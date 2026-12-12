export const examples = [
  { post: 'Everyone on my feed supports the transit plan. The whole city must be behind it.',
    issue: 'Sampling bias', question: 'Whose opinion would you miss if you only asked people you follow?' },
  { post: 'Either we build the new library this year or we give up on public education.',
    issue: 'False dilemma', question: 'What other ways could the city fund public education this year?' },
];

export const stages = [
  ['Send a packet', 'The sender keeps a copy until the receiver confirms delivery.'],
  ['Drop the packet', 'The packet is in flight. The sender waits for an acknowledgement.'],
  ['Retry delivery', 'The packet goes missing. The timer expires and the sender can retry.'],
  ['Acknowledge', 'The receiver checks the packet and sends an acknowledgement.'],
  ['Reset demo', 'The sender receives the acknowledgement and can send the next packet.'],
];

export const demoCrew = [
  { name: 'Sol', role: 'Navigator', age: 26 },
  { name: 'Iris', role: 'Medic', age: 24 },
  { name: 'Finch', role: 'Navigator', age: 30 },
  { name: 'Rue', role: 'Medic', age: 28 },
];
