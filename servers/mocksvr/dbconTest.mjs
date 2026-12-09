#!/usr/bin/env node

import { getCon }  from '../db/db_con1.js';

const conn = await getCon();

const [row] = await conn.query("show tables") ;

console.log(row[0]);
console.log(row);

conn.end();


