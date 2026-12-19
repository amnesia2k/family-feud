export const FAQS: [question: string, answer: string][] = [
  ["Which games can we play?", "Survey Says (two teams find the most popular answers, then Fast Money), Quiz Race (everyone answers on their phone, fastest right answers win) and Guess the Word (describe or act out the word on your phone while your team guesses). Never Have I Ever and Pictionary are next."],
  ["What do we need to play?", "A laptop on the TV or projector for the board, your phone to run the game, and guests' phones: one per team in Survey Says, one each in Quiz Race and Guess the Word."],
  ["Do guests need an app or an account?", "No. They scan the QR code on the TV (or type the room code) and play in the browser."],
  ["Can I write my own questions?", "Yes. Every game has packs you can write yourself: survey questions and answers, quiz questions with pictures, or word lists. Import a list, or copy our prompt into any AI chat assistant and paste its reply back. Packs are saved to your account."],
  ["How many people can play?", "Survey Says is two teams with one buzzer phone each, and as many people shouting answers as the room holds. Quiz Race and Guess the Word take up to 100 phones, solo or in teams."],
  ["Can we play several games in one night?", "Yes. Start an event from the Events page: guests join once with one code, their phones follow each game you put on, and every finished game adds points (3 for 1st, 2 for 2nd, 1 for 3rd) to one leaderboard on the TV."],
  ["Does it cost anything?", "Hosting is free right now."],
];

/** Questions hosts ask before their first game, as an accordion. */
export function Faq() {
  return (
    <section className="bg-paper px-5 py-20 sm:px-8" aria-labelledby="faq-title">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="font-display font-bold text-brand">Questions</p>
          <h2 id="faq-title" className="font-display text-4xl font-bold text-balance sm:text-5xl">
            Before the first buzzer.
          </h2>
        </div>
        <div className="flex flex-col gap-3">
          {FAQS.map(([question, answer]) => (
            <details key={question} className="group rounded-[var(--radius-panel)] border-2 border-line bg-canvas px-5 py-4 open:bg-paper">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
                {question}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-tint text-brand transition-transform group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="mt-3 text-pretty text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
