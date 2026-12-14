export type Section = {
    id: string;
    body: string;
    kind?: "text" | "instruction" | "data";
    priority?: number;
    source?: string;
    depends?: string[];
};
export type Document = {
    id: string;
    version: "0.1";
    sections: Section[];
};
export declare function validate(doc: Document): Document;
export declare function parse(input: string): Document;
export declare function markdown(doc: Document): string;
export declare function serialize(doc: Document): string;
export declare function context(doc: Document, id: string): string;
