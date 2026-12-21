#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import hred from './index.js';

let { stdin, stdout } = process;

async function getPackage() {
	return JSON.parse(
		await readFile(new URL('./package.json', import.meta.url))
	);
}

const { positionals: operands, values: options } = parseArgs({
	options: {
		help: {
			type: 'boolean',
			short: 'h'
		},
		version: {
			type: 'boolean',
			short: 'v'
		},
		file: {
			type: 'string',
			short: 'f'
		},
		url: {
			type: 'string',
			short: 'u'
		},
		raw: {
			type: 'boolean',
			short: 'r'
		},
		concat: {
			type: 'boolean',
			short: 'c'
		},
		xml: {
			type:'boolean',
			short: 'x'
		}
	},
	allowPositionals: true
});

if (options.version) {
	const pkg = await getPackage();
	console.log(pkg.version);
	process.exit(0);
}

if (options.help) {
	const pkg = await getPackage();
	console.log(
`hred version ${pkg.version}

Reduce HTML (and XML) to JSON from the command line.
Details at: https://github.com/danburzo/hred

Usage: hred [options...]

General options:

-h, --help                Print this help message
-V, --version             Print hred version

Input options:

-u <url>, --url=<url>     Specify base URL for relative HTML attributes
-x, --xml                 Parse input as XML rather than HTML
-f <file>, --file=<file>  Read the query from an external file instead of
                          passing it as an operand.

Output options:

-c, --concat              Output array as concatenated JSON records
-r, --raw                 Output raw (unquoted) strings

Examples:

Get the "alt" and "src" HTML attributes of images on a Wikipedia page:
	
	curl https://en.wikipedia.org/wiki/Banana | hred "img { @alt, @src }"

Read the titles and definitions of HTTP response codes from a MDN page:

	curl https://developer.mozilla.org/en-US/docs/Web/HTTP/Status | hred "
		dt { 
			a { 
				@href, 
				^ :scope > code @.textContent >> title
			} >> .,
			:scope + dd @.textContent
		}
	"
`);
	process.exit(0);
}

let query = options.file ? await readFile(options.file, 'utf8') : operands[0];

let content = '';

stdin
	.setEncoding('utf8')
	.on('readable', () => {
		let chunk;
		while ((chunk = stdin.read()) !== null) {
			content += chunk;
		}
	}).on('end', () => {
		let res = hred(content, query || '^', options.url, options.xml ? 'application/xml' : 'text/html'), out;
		if ((options.concat) && Array.isArray(res)) {
			out = res.map(it => {
				if (options.raw && typeof it === 'string') {
					return it;
				}
				return JSON.stringify(it, null, 2);
			}).join('\n');
		} else {
			out = options.raw && typeof res === 'string' ? res : JSON.stringify(res, null, 2);
		}
		if (out) {
			stdout.write(out + '\n');
		}
	});