import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync,writeFileSync} from 'node:fs';
import Game from './Game';

// The same initial React home page for browsers and crawlers, no user-agent detection.
// createRoot replaces this initial markup and restores any player session normally.
const path='dist/index.html';
const html=readFileSync(path,'utf8');
const marker='<div id="root"></div>';
if(!html.includes(marker))throw new Error('Missing homepage root for prerender');
writeFileSync(path,html.replace(marker,'<div id="root">'+renderToStaticMarkup(<Game/>)+'</div>'));
