/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

// Bug 1948378: remove this exception when the eslint import plugin fully
// supports exports in package.json files
// eslint-disable-next-line import/no-unresolved
import { testRule } from "stylelint-test-rule-node";
import stylelint from "stylelint";
import noMotionWithoutReducedMotion from "../rules/no-motion-without-reduced-motion.mjs";

let plugin = stylelint.createPlugin(
  noMotionWithoutReducedMotion.ruleName,
  noMotionWithoutReducedMotion
);
let {
  ruleName,
  rule: { messages },
} = plugin;

testRule({
  plugins: [plugin],
  ruleName,
  config: [true],
  fix: false,
  accept: [
    {
      code: `
        @media (prefers-reduced-motion: no-preference) {
          .x {
            transition: color 150ms;
          }
        }
      `,
      description:
        "transition inside prefers-reduced-motion: no-preference is valid",
    },
    {
      code: `
        @media not (prefers-reduced-motion) {
          .x {
            animation: slide 300ms;
          }
        }
      `,
      description: "animation inside not (prefers-reduced-motion) is valid",
    },
    {
      code: `
        .x {
          transition: none;
        }
      `,
      description: "transition: none is valid",
    },
    {
      code: `
        .x {
          animation: none;
        }
      `,
      description: "animation: none is valid",
    },
    {
      code: `
        .x {
          transition: initial;
        }
      `,
      description: "transition: initial is valid",
    },
    {
      code: `
        .x {
          scroll-behavior: auto;
        }
      `,
      description: "scroll-behavior: auto is valid",
    },
    {
      code: `
        @media (prefers-reduced-motion: no-preference) {
          html {
            scroll-behavior: smooth;
          }
        }
      `,
      description:
        "scroll-behavior: smooth inside prefers-reduced-motion: no-preference is valid",
    },
    {
      code: `
        @media (min-width: 768px) and (prefers-reduced-motion: no-preference) {
          .x {
            transition: all 200ms;
          }
        }
      `,
      description:
        "transition inside complex media query with prefers-reduced-motion: no-preference is valid",
    },
    {
      code: `
        .x {
          /* reduced-motion-ok */
          transition: color 150ms;
        }
      `,
      description: "transition with escape hatch comment is valid",
    },
    {
      code: `
        /* motion-ok */
        .x {
          transition: color 150ms;
        }
      `,
      description: "transition with escape hatch comment before rule is valid",
    },
    {
      code: `
        .x {
          transition: color 150ms;
        }
        @media (prefers-reduced-motion: reduce) {
          .x {
            transition: none;
          }
        }
      `,
      description:
        "transition with reduced-motion override in separate media query is valid",
    },
  ],

  reject: [
    {
      code: `
        .x {
          transition: color 150ms;
        }
      `,
      message: messages.rejected("transition"),
      description: "transition at top-level should be flagged",
    },
    {
      code: `
        .button {
          animation: fadeIn 300ms;
        }
      `,
      message: messages.rejected("animation"),
      description: "animation at top-level should be flagged",
    },
    {
      code: `
        html {
          scroll-behavior: smooth;
        }
      `,
      message: messages.rejected("scroll-behavior"),
      description: "scroll-behavior: smooth at top-level should be flagged",
    },
    {
      code: `
        .x {
          transition-property: transform;
        }
      `,
      message: messages.rejected("transition-property"),
      description: "transition-property at top-level should be flagged",
    },
    {
      code: `
        .x {
          animation-name: slide;
        }
      `,
      message: messages.rejected("animation-name"),
      description: "animation-name at top-level should be flagged",
    },
    {
      code: `
        @media (min-width: 768px) {
          .x {
            transition: all 200ms;
          }
        }
      `,
      message: messages.rejected("transition"),
      description:
        "transition inside non-reduced-motion media query should be flagged",
    },
    {
      code: `
        @media (prefers-reduced-motion: reduce) {
          .x {
            transition: color 150ms;
          }
        }
      `,
      message: messages.rejected("transition"),
      description:
        "transition inside prefers-reduced-motion: reduce should be flagged",
    },
  ],
});
