import { JSDOM } from 'jsdom';
import qsx from 'qsx';

export default function(content, query, url, contentType) {
	let doc = new JSDOM(content, { url, contentType }).window.document;
	return qsx(doc, query);
}