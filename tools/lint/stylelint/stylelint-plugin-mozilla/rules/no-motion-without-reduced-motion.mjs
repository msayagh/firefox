/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import stylelint from "stylelint";
import { namespace } from "../helpers.mjs";

const {
  utils: { report, ruleMessages, validateOptions },
} = stylelint;

const ruleName = namespace("no-motion-without-reduced-motion");

const messages = ruleMessages(ruleName, {
  rejected: property =>
    `${property} should be wrapped in a @media (prefers-reduced-motion: no-preference) query to respect user motion preferences.`,
});

const meta = {
  url: "https://firefox-source-docs.mozilla.org/code-quality/lint/linters/stylelint-plugin-mozilla/rules/no-motion-without-reduced-motion.html",
  fixable: false,
};

const MOTION_PROPERTIES = [
  "transition",
  "transition-property",
  "animation",
  "animation-name",
];

const MOTION_DISABLING_VALUES = ["none", "initial", "unset", "revert"];

function isScrollBehaviorSmooth(decl) {
  return decl.prop === "scroll-behavior" && decl.value.trim() === "smooth";
}

function isMotionProperty(decl) {
  return (
    MOTION_PROPERTIES.includes(decl.prop) || isScrollBehaviorSmooth(decl)
  );
}

function isMotionDisablingValue(value) {
  const trimmedValue = value.trim().toLowerCase();
  return MOTION_DISABLING_VALUES.includes(trimmedValue);
}

function hasMotionDisablingValue(decl) {
  if (!isMotionProperty(decl)) {
    return false;
  }
  return isMotionDisablingValue(decl.value);
}

function isInsideReducedMotionQuery(node) {
  let parent = node.parent;

  while (parent) {
    if (parent.type === "atrule" && parent.name === "media") {
      const params = parent.params.toLowerCase();
      
      if (
        params.includes("prefers-reduced-motion") &&
        (params.includes("no-preference") ||
          params.match(/not\s+\([^)]*prefers-reduced-motion[^)]*\)/))
      ) {
        return true;
      }
    }
    parent = parent.parent;
  }

  return false;
}

function hasReducedMotionOverride(root, ruleNode, decl) {
  const selector = ruleNode.selector;
  if (!selector) {
    return false;
  }

  let foundOverride = false;

  root.walkAtRules("media", atRule => {
    const params = atRule.params.toLowerCase();
    
    if (
      params.includes("prefers-reduced-motion") &&
      params.includes("reduce") &&
      !params.includes("no-preference")
    ) {
      atRule.walkRules(rule => {
        if (rule.selector === selector) {
          rule.walkDecls(overrideDecl => {
            if (
              overrideDecl.prop === decl.prop &&
              isMotionDisablingValue(overrideDecl.value)
            ) {
              foundOverride = true;
            }
          });
        }
      });
    }
  });

  return foundOverride;
}

function hasEscapeHatch(decl) {
  const prevComment = decl.prev();
  if (prevComment && prevComment.type === "comment") {
    const commentText = prevComment.text.toLowerCase();
    return (
      commentText.includes("stylelint-disable") ||
      commentText.includes("reduced-motion-ok") ||
      commentText.includes("motion-ok")
    );
  }

  const parent = decl.parent;
  if (parent && parent.prev && parent.prev()) {
    const prevNode = parent.prev();
    if (prevNode.type === "comment") {
      const commentText = prevNode.text.toLowerCase();
      return (
        commentText.includes("stylelint-disable") ||
        commentText.includes("reduced-motion-ok") ||
        commentText.includes("motion-ok")
      );
    }
  }

  return false;
}

const ruleFunction = (primaryOption, secondaryOptions = {}) => {
  return (root, result) => {
    const validOptions = validateOptions(result, ruleName, {
      actual: primaryOption,
      possible: [true],
    });

    if (!validOptions) {
      return;
    }

    root.walkDecls(decl => {
      if (!isMotionProperty(decl)) {
        return;
      }

      if (hasMotionDisablingValue(decl)) {
        return;
      }

      if (hasEscapeHatch(decl)) {
        return;
      }

      if (isInsideReducedMotionQuery(decl)) {
        return;
      }

      const ruleNode = decl.parent;
      if (hasReducedMotionOverride(root, ruleNode, decl)) {
        return;
      }

      report({
        message: messages.rejected(decl.prop),
        node: decl,
        result,
        ruleName,
      });
    });
  };
};

ruleFunction.ruleName = ruleName;
ruleFunction.messages = messages;
ruleFunction.meta = meta;

export default ruleFunction;
