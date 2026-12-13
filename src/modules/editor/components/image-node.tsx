"use client";
/* eslint-disable @next/next/no-img-element */

import type { JSX } from "react";
import {
  $applyNodeReplacement,
  DecoratorNode,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread
} from "lexical";

export type SerializedImageNode = Spread<
  {
    altText: string;
    fileId: string;
  },
  SerializedLexicalNode
>;

export class ImageNode extends DecoratorNode<JSX.Element> {
  __fileId: string;
  __altText: string;

  static getType() {
    return "image";
  }

  static clone(node: ImageNode) {
    return new ImageNode(node.__fileId, node.__altText, node.__key);
  }

  static importJSON(serializedNode: SerializedImageNode) {
    return $createImageNode(serializedNode.fileId, serializedNode.altText);
  }

  constructor(fileId: string, altText: string, key?: NodeKey) {
    super(key);
    this.__fileId = fileId;
    this.__altText = altText;
  }

  exportJSON(): SerializedImageNode {
    return {
      ...super.exportJSON(),
      type: "image",
      version: 1,
      fileId: this.__fileId,
      altText: this.__altText
    };
  }

  createDOM() {
    const element = document.createElement("span");
    element.className = "block";
    return element;
  }

  updateDOM() {
    return false;
  }

  decorate() {
    // The source is an authenticated/public-policy route, never an arbitrary URL.
    return (
      <img
        src={`/api/files/${encodeURIComponent(this.__fileId)}`}
        alt={this.__altText}
        className="my-4 h-auto max-w-full rounded-lg"
      />
    );
  }
}

export function $createImageNode(fileId: string, altText: string) {
  return $applyNodeReplacement(new ImageNode(fileId, altText));
}

export function $isImageNode(
  node: LexicalNode | null | undefined
): node is ImageNode {
  return node instanceof ImageNode;
}
