// Icons.js: the small drawings (icons) used by the screens, in one place.
// Each icon is written in SVG, a drawing language that the browser understands:
//   <circle>    a circle: cx, cy = centre, r = size (radius)
//   <polyline>  a line through some points: "x,y x,y x,y"
// Every drawing is 24 x 24 units: (0,0) is the top left corner, (24,24) the bottom right.
// To change a colour, edit fill (inside colour) or stroke (line colour).

// "Direct debit": a purple circle with two arrows going round
// (= paid automatically every month). Shown on the "Este mês" cards.
export const direct_debit_icon = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <!-- Background: purple circle that fills the whole drawing -->
    <circle cx="12" cy="12" r="12" fill="#5e5ce6" />

    <!-- The arrows: white lines with round ends -->
    <g fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <!-- Top arrow: a line going right... -->
      <polyline points="7,11 7,9.5 17,9.5" />
      <!-- ...with its arrow head pointing right -->
      <polyline points="14.5,7 17,9.5 14.5,12" />

      <!-- Bottom arrow: a line going left... -->
      <polyline points="17,13 17,14.5 7,14.5" />
      <!-- ...with its arrow head pointing left -->
      <polyline points="9.5,12 7,14.5 9.5,17" />
    </g>
  </svg>`;
