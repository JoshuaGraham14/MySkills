// Direction of the last move: 1 forward, -1 back. Exit variants read it when they resolve, so a
// slide leaves upwards when you go forward and downwards when you go back.
export const nav = { dir: 1 as 1 | -1 };

export type SlideProps = { step: number };
