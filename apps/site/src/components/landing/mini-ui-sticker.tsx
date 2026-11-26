import { clsx } from "clsx";

export type MiniUiStickerVariant =
  "board" | "timeline" | "whiteboard" | "sticky" | "page" | "local-check";

export interface MiniUiStickerProps {
  variant: MiniUiStickerVariant;
  size?: "inline" | "sm" | "md" | "lg";
  tilt?: "none" | "left" | "right";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MiniUiStickerProps["size"]>, string> = {
  inline: "mx-[0.06em] inline-flex h-[1.05em] w-[1.05em] align-[-0.18em]",
  sm: "inline-flex size-10",
  md: "inline-flex size-20",
  lg: "inline-flex size-24",
};

const TILT_CLASSES: Record<NonNullable<MiniUiStickerProps["tilt"]>, string> = {
  none: "",
  left: "-rotate-6 hover:rotate-0",
  right: "rotate-6 hover:rotate-0",
};

function StickerGlyph({ variant }: { variant: MiniUiStickerVariant }) {
  switch (variant) {
    case "board":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-full w-full"
        >
          <path
            d="M12.1 2.8q-6.3 0-6.8 .2q-.5 .1-1.1 .5q-.5 .4-.9 1q-.4 .5-.5 1.1q-.2 .6-.2 6.7q0 6.2 .1 6.8q.1 .6 .4 1.1q.3 .5 .6 .8q.3 .3 .6 .5q.3 .2 .7 .4q.4 .1 .8 .2q.4 .1 6.6 0q6.1 0 6.6-.1q.4-.1 1-.4q.6-.3 .9-.6q.3-.3 .5-.6q.2-.4 .4-.8q.1-.3 .1-.8q.1-.5 .1-6.5q0-6-.1-6.5q-.1-.5-.4-1.1q-.3-.5-.6-.8q-.3-.3-.7-.6q-.4-.2-1.1-.4q-.7-.1-7-.1z"
            fill="#868788"
            fillOpacity="0.22"
          />
          <path
            d="M11.6 2q-6.3 0-6.9 .2q-.5 .1-1 .5q-.6 .4-1 1q-.3 .5-.5 1.1q-.1 .6-.1 6.7q-.1 6.2 .1 6.8q.1 .6 .4 1.1q.3 .5 .6 .8q.2 .3 .6 .5q.3 .2 .6 .4q.4 .1 .8 .2q.5 .1 6.6 0q6.1 0 6.6-.1q.5-.1 1.1-.4q.6-.3 .8-.6q.3-.3 .5-.6q.3-.4 .4-.8q.1-.3 .2-.8q.1-.5 .1-6.5q-.1-6-.2-6.5q-.1-.5-.4-1.1q-.3-.5-.6-.8q-.3-.3-.7-.6q-.4-.2-1.1-.4q-.7-.1-6.9-.1z"
            fill="#FFFFFF"
            stroke="#1F2933"
            strokeOpacity="0.3"
            strokeWidth="0.32"
          />
          <path
            d="M5.87 4.09L17.63 4.09A1.68 1.68 0 0 1 19.31 5.77L19.31 17.53A1.68 1.68 0 0 1 17.63 19.21L5.87 19.21A1.68 1.68 0 0 1 4.19 17.53L4.19 5.77A1.68 1.68 0 0 1 5.87 4.09Z"
            fill="#F4F6F8"
            fillRule="evenodd"
          />
          <path
            d="M5.87 4.09L17.63 4.09A1.68 1.68 0 0 1 19.31 5.77L19.31 17.53A1.68 1.68 0 0 1 17.63 19.21L5.87 19.21A1.68 1.68 0 0 1 4.19 17.53L4.19 5.77A1.68 1.68 0 0 1 5.87 4.09ZM7.97 7.45L7.97 15.43M11.75 7.45L11.75 11.65M15.53 7.45L15.53 13.75"
            stroke="#1F2933"
            strokeWidth="1.5"
          />
          <path
            d="M6.55 5.73L6.09 5.77L5.91 5.92L5.85 6.07L5.84 8.05M5.84 9.56h.01"
            stroke="#FFFFFF"
            strokeWidth="1"
            strokeOpacity="0.92"
          />
          <path
            d="M21.95 3.03C21.52 2.66 20.72 2.17 20.72 1.55C20.72 0.69 21.7 0.56 21.95 1.24C22.2 0.56 23.18 0.69 23.18 1.55C23.18 2.17 22.38 2.66 21.95 3.03Z"
            fill="#2F6FDE"
          />
          <path
            d="M1.47 21.27Q1.69 22.05 2.47 22.27Q1.69 22.49 1.47 23.27Q1.25 22.49 0.47 22.27Q1.25 22.05 1.47 21.27Z"
            fill="#E0453A"
          />
        </svg>
      );

    case "timeline":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-full w-full"
        >
          <path
            d="M4.8 2.2q-1.3 0-1.8 .4q-.4 .3-.7 .8q-.3 .4-.3 9q0 8.6 .3 9.1q.3 .5 .7 .8q.4 .3 .9 .5q.5 .1 1 .1q.5 0 1-.2q.5-.2 .8-.6q.4-.3 .6-.7q.2-.4 .3-.8q.1-.4 .1-1.1q0-.8 .1-1.1q.1-.3 .5-.7q.4-.4 .8-.5q.3-.1 .7-.1q.4 .1 .7 .4q.2 .2 .4 .5q.1 .2 .1 .9q0 .7 .2 1.1q.1 .5 .4 .9q.3 .4 .8 .7q.5 .3 1 .5q.5 .1 3.2 .1q2.7-.1 3.1-.2q.5-.1 .9-.3q.4-.3 .7-.7q.3-.3 .5-.8q.2-.4 .1-1.9q0-1.5-.2-2q-.2-.5-.8-1.1q-.6-.5-.8-.8q-.1-.2-.2-1.6q0-1.4-.1-1.9q-.2-.6-.5-1q-.3-.4-.8-.8q-.6-.4-.8-.7q-.2-.2-.3-.5q0-.2 0-1.5q-.1-1.3-.2-1.6q-.1-.4-.3-.7q-.3-.4-.7-.7q-.4-.3-.9-.5q-.5-.1-3.3-.1q-2.7-.1-3.6 .1q-.8 .2-1.1 .1q-.3-.1-.8-.4q-.5-.4-1.7-.4z"
            fill="#1D1530"
            fillOpacity="0.22"
          />
          <path
            d="M4.2 1.4q-1.2 0-1.7 .4q-.5 .3-.8 .8q-.3 .4-.3 9q0 8.6 .3 9.1q.3 .5 .7 .8q.4 .3 .9 .5q.5 .1 1.1 .1q.5 0 1-.2q.4-.2 .8-.6q.3-.3 .5-.7q.3-.4 .3-.8q.1-.4 .1-1.1q0-.8 .2-1.1q.1-.3 .5-.7q.4-.4 .7-.5q.4-.1 .8-.1q.4 .1 .6 .4q.3 .2 .4 .5q.1 .2 .1 .9q.1 .7 .2 1.1q.1 .5 .5 .9q.3 .4 .7 .7q.5 .3 1 .5q.6 .1 3.2 .1q2.7-.1 3.2-.2q.4-.1 .8-.3q.5-.3 .8-.7q.2-.3 .4-.8q.2-.4 .2-1.9q0-1.5-.3-2q-.2-.5-.8-1.1q-.5-.5-.7-.8q-.2-.2-.2-1.6q0-1.4-.2-1.9q-.1-.6-.4-1q-.3-.4-.9-.8q-.5-.4-.7-.7q-.2-.2-.3-.5q-.1-.2-.1-1.5q0-1.3-.2-1.6q-.1-.4-.3-.7q-.2-.4-.6-.7q-.4-.3-.9-.5q-.6-.1-3.3-.1q-2.8-.1-3.6 .1q-.9 .2-1.1 .1q-.3-.1-.8-.4q-.6-.4-1.8-.4z"
            fill="#FFFFFF"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="0.32"
          />
          <path
            d="M4.19 4.09L4.19 19.21M4.19 8.71L5.87 8.71M4.19 14.59L5.87 14.59"
            stroke="#1D1530"
            strokeWidth="3.1"
          />
          <path
            d="M4.19 4.09L4.19 19.21M4.19 8.71L5.87 8.71M4.19 14.59L5.87 14.59"
            stroke="#3FDDA4"
            strokeWidth="2"
          />
          <path
            d="M7.97 4.93A0.84 0.84 0 0 1 8.81 4.09L13.85 4.09A0.84 0.84 0 0 1 14.69 4.93L14.69 6.61A0.84 0.84 0 0 1 13.85 7.45L8.81 7.45A0.84 0.84 0 0 1 7.97 6.61Z"
            fill="#3FDDA4"
            fillRule="evenodd"
          />
          <path
            d="M10.49 10.81A0.84 0.84 0 0 1 11.33 9.97L16.37 9.97A0.84 0.84 0 0 1 17.21 10.81L17.21 12.49A0.84 0.84 0 0 1 16.37 13.33L11.33 13.33A0.84 0.84 0 0 1 10.49 12.49Z"
            fill="#3FDDA4"
            fillRule="evenodd"
          />
          <path
            d="M12.59 16.69A0.84 0.84 0 0 1 13.43 15.85L18.47 15.85A0.84 0.84 0 0 1 19.31 16.69L19.31 18.37A0.84 0.84 0 0 1 18.47 19.21L13.43 19.21A0.84 0.84 0 0 1 12.59 18.37Z"
            fill="#3FDDA4"
            fillRule="evenodd"
          />
          <path
            d="M7.97 4.93A0.84 0.84 0 0 1 8.81 4.09L13.85 4.09A0.84 0.84 0 0 1 14.69 4.93L14.69 6.61A0.84 0.84 0 0 1 13.85 7.45L8.81 7.45A0.84 0.84 0 0 1 7.97 6.61ZM10.49 10.81A0.84 0.84 0 0 1 11.33 9.97L16.37 9.97A0.84 0.84 0 0 1 17.21 10.81L17.21 12.49A0.84 0.84 0 0 1 16.37 13.33L11.33 13.33A0.84 0.84 0 0 1 10.49 12.49ZM12.59 16.69A0.84 0.84 0 0 1 13.43 15.85L18.47 15.85A0.84 0.84 0 0 1 19.31 16.69L19.31 18.37A0.84 0.84 0 0 1 18.47 19.21L13.43 19.21A0.84 0.84 0 0 1 12.59 18.37Z"
            stroke="#1D1530"
            strokeWidth="1.5"
          />
          <path
            d="M18.75 0.69L19.3 1.81L20.54 1.99L19.65 2.87L19.86 4.1L18.75 3.52L17.64 4.1L17.85 2.87L16.96 1.99L18.2 1.81Z"
            fill="#FFD43B"
          />
          <path
            d="M9.15 21.05Q9.42 22 10.37 22.27Q9.42 22.54 9.15 23.49Q8.88 22.54 7.93 22.27Q8.88 22 9.15 21.05Z"
            fill="#FF9563"
          />
        </svg>
      );

    case "whiteboard":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-full w-full"
        >
          <path
            d="M12.4 3.2q-6.4 0-7 .2q-.6 .1-1.2 .5q-.5 .4-.9 1q-.4 .6-.6 1.3q-.1 .7-.1 4.2q0 3.4 .1 3.8q0 .4 .2 .9q.1 .4 .3 .7q.2 .3 .6 .6q.4 .4 .8 .7q.4 .2 .5 .5q.2 .2 .3 .6q.1 .3-.1 1.1q-.1 .9-.1 1.3q.1 .4 .3 .7q.1 .3 .4 .6q.3 .3 .6 .6q.4 .2 .7 .3q.4 .1 .8 .1q.4 0 .7 0q.3-.1 .7-.3q.4-.1 1.1-.9q.7-.7 .9-.8q.3 0 .8 0q.6-.1 1 .1q.4 .1 .9 .7q.5 .6 1 .9q.5 .2 1.1 .3q.7 0 1.3-.2q.6-.2 1-.6q.4-.3 .6-.9q.3-.5 .3-1q0-.4-.1-1.1q-.2-.6-.1-1q.1-.3 .2-.5q.2-.2 .8-.6q.5-.4 .8-.8q.3-.3 .6-.8q.2-.4 .3-.8q.1-.3 .1-4.1q0-3.8-.1-4.2q0-.4-.2-.8q-.2-.5-.4-.7q-.2-.3-.6-.6q-.3-.4-.7-.5q-.3-.2-.8-.4q-.4-.1-6.8-.1z"
            fill="#1D1530"
            fillOpacity="0.22"
          />
          <path
            d="M11.8 2.4q-6.4 0-7 .2q-.5 .1-1.1 .5q-.6 .4-1 1q-.4 .6-.5 1.3q-.2 .7-.2 4.2q0 3.4 .1 3.8q.1 .4 .2 .9q.2 .4 .4 .7q.2 .3 .5 .6q.4 .4 .8 .7q.4 .2 .6 .5q.2 .2 .2 .6q.1 .3 0 1.1q-.2 .9-.1 1.3q.1 .4 .2 .7q.2 .3 .4 .6q.3 .3 .7 .6q.3 .2 .7 .3q.3 .1 .7 .1q.4 0 .8 0q.3-.1 .6-.3q.4-.1 1.1-.9q.7-.7 1-.8q.2 0 .8 0q.5-.1 .9 .1q.4 .1 1 .7q.5 .6 1 .9q.4 .2 1.1 .3q.6 0 1.2-.2q.6-.2 1-.6q.4-.3 .7-.9q.2-.5 .3-1q0-.4-.2-1.1q-.1-.6 0-1q0-.3 .2-.5q.1-.2 .7-.6q.6-.4 .9-.8q.3-.3 .5-.8q.2-.4 .3-.8q.1-.3 .1-4.1q0-3.8 0-4.2q-.1-.4-.3-.8q-.2-.5-.4-.7q-.2-.3-.5-.6q-.4-.4-.7-.5q-.4-.2-.8-.4q-.5-.1-6.9-.1z"
            fill="#FFFFFF"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="0.32"
          />
          <path
            d="M7.55 19.21L9.23 14.59M15.95 19.21L14.27 14.59M11.75 14.59L11.75 17.11"
            stroke="#1D1530"
            strokeWidth="3.1"
          />
          <path
            d="M5.87 4.51L17.63 4.51A1.68 1.68 0 0 1 19.31 6.19L19.31 12.91A1.68 1.68 0 0 1 17.63 14.59L5.87 14.59A1.68 1.68 0 0 1 4.19 12.91L4.19 6.19A1.68 1.68 0 0 1 5.87 4.51Z"
            fill="#3FDDA4"
            fillRule="evenodd"
          />
          <path
            d="M7.55 19.21L9.23 14.59M15.95 19.21L14.27 14.59M11.75 14.59L11.75 17.11"
            stroke="#A98BFF"
            strokeWidth="2"
          />
          <path
            d="M5.87 4.51L17.63 4.51A1.68 1.68 0 0 1 19.31 6.19L19.31 12.91A1.68 1.68 0 0 1 17.63 14.59L5.87 14.59A1.68 1.68 0 0 1 4.19 12.91L4.19 6.19A1.68 1.68 0 0 1 5.87 4.51Z"
            fill="#3FDDA4"
            fillRule="evenodd"
          />
          <path
            d="M5.87 4.51L17.63 4.51A1.68 1.68 0 0 1 19.31 6.19L19.31 12.91A1.68 1.68 0 0 1 17.63 14.59L5.87 14.59A1.68 1.68 0 0 1 4.19 12.91L4.19 6.19A1.68 1.68 0 0 1 5.87 4.51ZM7.55 11.23L10.49 8.71L13.01 10.39L15.95 7.87"
            stroke="#1D1530"
            strokeWidth="1.5"
          />
          <path
            d="M8.53 6.15L6.24 6.16L6 6.24L5.85 6.41M5.84 7.91h.01"
            stroke="#FFFFFF"
            strokeWidth="1"
            strokeOpacity="0.92"
          />
          <path
            d="M2.43 19.14Q2.8 20.62 4.28 20.99Q2.8 21.36 2.43 22.84Q2.06 21.36 0.58 20.99Q2.06 20.62 2.43 19.14Z"
            fill="#FF6FB5"
          />
          <path
            d="M22.27 0.57Q22.54 1.52 23.49 1.79Q22.54 2.06 22.27 3.01Q22 2.06 21.05 1.79Q22 1.52 22.27 0.57Z"
            fill="#FF6FB5"
          />
        </svg>
      );

    case "sticky":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-full w-full"
        >
          <path
            d="M12.3 2.8q-6.5 0-7 .2q-.5 .1-1.1 .5q-.5 .4-.9 .9q-.4 .6-.5 1.1q-.2 .6-.2 6.7q0 6.2 0 6.6q.1 .3 .2 .8q.2 .5 .5 .9q.3 .4 .6 .7q.3 .3 .8 .5q.4 .2 .9 .3q.4 .1 4.8 .1q4.5 .1 5-.1q.4-.1 .7-.3q.2-.2 2.7-2.7q2.6-2.5 2.8-2.9q.3-.4 .3-.8q.1-.3 .1-4.6q0-4.2-.1-4.7q0-.4-.2-.8q-.1-.4-.4-.8q-.2-.3-.6-.6q-.3-.4-.7-.6q-.4-.2-.8-.3q-.5-.1-6.9-.1z"
            fill="#786957"
            fillOpacity="0.22"
          />
          <path
            d="M11.7 2q-6.4 0-7 .2q-.5 .1-1 .5q-.6 .4-.9 .9q-.4 .6-.6 1.1q-.1 .6-.1 6.7q-.1 6.2 0 6.6q0 .3 .2 .8q.2 .5 .4 .9q.3 .4 .6 .7q.4 .3 .8 .5q.5 .2 .9 .3q.4 .1 4.9 .1q4.4 .1 4.9-.1q.5-.1 .7-.3q.3-.2 2.8-2.7q2.5-2.5 2.8-2.9q.2-.4 .3-.8q.1-.3 .1-4.6q0-4.2-.1-4.7q-.1-.4-.2-.8q-.2-.4-.4-.8q-.3-.3-.6-.6q-.4-.4-.8-.6q-.4-.2-.8-.3q-.4-.1-6.9-.1z"
            fill="#FFFFFF"
            stroke="#45383A"
            strokeOpacity="0.3"
            strokeWidth="0.32"
          />
          <path
            d="M5.87 4.09L17.63 4.09A1.68 1.68 0 0 1 19.31 5.77L19.31 14.17L14.27 19.21L5.87 19.21A1.68 1.68 0 0 1 4.19 17.53L4.19 5.77A1.68 1.68 0 0 1 5.87 4.09Z"
            fill="#FCE7A2"
            fillRule="evenodd"
          />
          <path
            d="M5.87 4.09L17.63 4.09A1.68 1.68 0 0 1 19.31 5.77L19.31 14.17L14.27 19.21L5.87 19.21A1.68 1.68 0 0 1 4.19 17.53L4.19 5.77A1.68 1.68 0 0 1 5.87 4.09ZM19.31 14.17L15.53 14.17A1.26 1.26 0 0 0 14.27 15.43L14.27 19.21M7.97 8.29L15.53 8.29M7.97 11.65L12.17 11.65"
            stroke="#45383A"
            strokeWidth="1.5"
          />
          <path
            d="M9.04 5.73L6.25 5.73L5.87 5.88M5.84 7.36h.01"
            stroke="#FFFFFF"
            strokeWidth="1"
            strokeOpacity="0.92"
          />
          <path
            d="M21.95 3.03C21.52 2.66 20.72 2.17 20.72 1.55C20.72 0.69 21.7 0.56 21.95 1.24C22.2 0.56 23.18 0.69 23.18 1.55C23.18 2.17 22.38 2.66 21.95 3.03Z"
            fill="#F9C2D6"
          />
          <path
            d="M1.47 21.27Q1.69 22.05 2.47 22.27Q1.69 22.49 1.47 23.27Q1.25 22.49 0.47 22.27Q1.25 22.05 1.47 21.27Z"
            fill="#F9C2D6"
          />
        </svg>
      );

    case "page":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-full w-full"
        >
          <path
            d="M12.2 2.4q-1.1 0-2 .2q-.8 .2-1.8 .5q-.9 .4-1.7 .9q-.8 .6-1.5 1.3q-.8 .8-1.3 1.5q-.5 .8-.9 1.8q-.4 1-.6 1.9q-.2 .9-.2 2q0 1 .2 2q.2 .9 .6 1.9q.4 1 1 1.7q.5 .8 1.2 1.5q.7 .7 1.6 1.3q.8 .5 1.7 .9q.9 .3 1.9 .5q1 .2 2 .2q1 0 2-.2q.9-.2 1.8-.6q1-.4 1.8-.9q.8-.6 1.5-1.3q.8-.8 1.3-1.7q.6-.8 .9-1.7q.3-.8 .5-1.8q.2-1 .2-2q0-.9-.3-2q-.2-1-.5-1.8q-.4-.8-.9-1.7q-.6-.8-1.3-1.5q-.7-.7-1.5-1.2q-.8-.6-1.7-1q-1-.4-2-.5q-.9-.2-2-.2z"
            fill="#3E5366"
            fillOpacity="0.22"
          />
          <path
            d="M11.6 1.6q-1 0-1.9 .2q-.9 .2-1.8 .5q-.9 .4-1.7 .9q-.8 .6-1.6 1.3q-.7 .8-1.2 1.5q-.5 .8-1 1.8q-.4 1-.5 1.9q-.2 .9-.2 2q0 1 .2 2q.2 .9 .6 1.9q.4 1 .9 1.7q.5 .8 1.2 1.5q.8 .7 1.6 1.3q.8 .5 1.7 .9q.9 .3 1.9 .5q1.1 .2 2.1 .2q1 0 1.9-.2q.9-.2 1.9-.6q.9-.4 1.7-.9q.8-.6 1.6-1.3q.7-.8 1.3-1.7q.5-.8 .8-1.7q.4-.8 .6-1.8q.1-1 .1-2q0-.9-.2-2q-.2-1-.6-1.8q-.3-.8-.9-1.7q-.5-.8-1.2-1.5q-.7-.7-1.5-1.2q-.8-.6-1.8-1q-1-.4-1.9-.5q-1-.2-2.1-.2z"
            fill="#FFFFFF"
            stroke="#1F2A5C"
            strokeOpacity="0.3"
            strokeWidth="0.32"
          />
          <path
            d="M19.73 11.65A7.98 7.98 0 1 1 3.77 11.65A7.98 7.98 0 1 1 19.73 11.65Z"
            fill="#9BD0FF"
            fillRule="evenodd"
          />
          <path
            d="M19.73 11.65A7.98 7.98 0 1 1 3.77 11.65A7.98 7.98 0 1 1 19.73 11.65ZM9.65 9.55A2.1 2.1 0 1 1 13.01 11.23C12.25 11.73 11.75 12.15 11.75 12.91L11.75 13.33M11.75 15.85L11.76 15.85"
            stroke="#1F2A5C"
            strokeWidth="1.5"
          />
          <path
            d="M9.76 5.64L9.03 5.93L8.25 6.37L7.61 6.86L7.05 7.4M6.18 8.63h.01"
            stroke="#E3F2FF"
            strokeWidth="1"
            strokeOpacity="0.92"
          />
          <path
            d="M20.35 0.69L20.9 1.81L22.14 1.99L21.25 2.87L21.46 4.1L20.35 3.52L19.24 4.1L19.45 2.87L18.56 1.99L19.8 1.81Z"
            fill="#FFB6F0"
          />
          <path
            d="M1.79 21.05Q2.06 22 3.01 22.27Q2.06 22.54 1.79 23.49Q1.52 22.54 0.57 22.27Q1.52 22 1.79 21.05Z"
            fill="#D7FF7A"
          />
        </svg>
      );

    case "local-check":
      return (
        <svg
          viewBox="0 0 36 30"
          fill="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          {/* Browser / IndexedDB local cylinder */}
          <ellipse
            cx="16"
            cy="8"
            rx="9"
            ry="3.2"
            className="fill-white/90 stroke-[#174ECF] dark:fill-blue-950/90 dark:stroke-[#6691F5]"
            strokeWidth="1.4"
          />
          <path
            d="M7 8 V20.5 C7 22.3 11 23.7 16 23.7 C17.6 23.7 19.1 23.5 20.4 23.2"
            className="stroke-[#174ECF] dark:stroke-[#6691F5]"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M25 8 V14"
            className="stroke-[#174ECF] dark:stroke-[#6691F5]"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M7 14.2 C7 16 11 17.4 16 17.4 C17.5 17.4 18.9 17.2 20.1 17"
            className="stroke-[#174ECF]/65 dark:stroke-[#6691F5]/75"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {/* Emerald check seal */}
          <circle
            cx="26"
            cy="20.5"
            r="6"
            className="fill-emerald-500 dark:fill-emerald-400"
          />
          <path
            d="M23.3 20.6 L25.1 22.4 L28.9 18.6"
            className="stroke-white dark:stroke-neutral-950"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function MiniUiSticker({
  variant,
  size = "md",
  tilt = "none",
  className,
}: MiniUiStickerProps) {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        "landing-motion shrink-0 items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] select-none",
        SIZE_CLASSES[size],
        TILT_CLASSES[tilt],
        className,
      )}
    >
      <StickerGlyph variant={variant} />
    </span>
  );
}
