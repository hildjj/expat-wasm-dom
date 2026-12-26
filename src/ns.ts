export const NS = {
  XML: 'http://www.w3.org/XML/1998/namespace',
  XMLNS: 'http://www.w3.org/2000/xmlns/',
  XHTML: 'https://www.w3.org/1999/xhtml/',
  XLINK: 'https://www.w3.org/1999/xlink',
  XInclude: 'https://www.w3.org/2001/XInclude/',
  XSLT: 'https://www.w3.org/1999/XSL/Transform',
  XSD: 'https://www.w3.org/2001/XMLSchema',
  DT: 'https://www.w3.org/2001/XMLSchema-datatypes',
  RDFS: 'http://www.w3.org/2000/01/rdf-schema#',
  RDF: 'http://www.w3.org/1999/02/%C2%B422-rdf-syntax-ns#',
  SVG: 'https://www.w3.org/2000/svg',
};

export interface Stringable {
  toString(): string;
}
