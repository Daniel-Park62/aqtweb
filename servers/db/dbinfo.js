const configs = {
    local: { // localhost
      // host: process.env.AQTDBIP  ?? 'localhost',
      // port: process.env.AQTDBPORT  ||'3306',
      socketPath: '\\\\.\\pipe.\\MySQL',
      // socketPath: '/tmp/mysql.sock',
      user: process.env.AQTDBUSER || 'aqtusr',
      password: process.env.AQTDBPASS || 'Dawinit1!',
      database: process.env.AQTDBNAME || 'aqtdb',
      connectionLimit: 5,
      dateStrings : true ,
      bigIntAsNumber: true,
      insertIdAsNumber : true,
      decimalAsNumber : true,
      multipleStatements:true,
    },
    real: { // real server db info
      host: process.env.AQTDBIP  ?? '10.232.178.75',
      port: process.env.AQTDBPORT  ||'3306',
      user: process.env.AQTDBUSER || 'aqtusr',
      password: process.env.AQTDBPASS || 'Dawinit1!',
      database: process.env.AQTDBNAME || 'aqtdb',
      connectionLimit: 5,
      dateStrings : true ,
      bigIntAsNumber: true,
      insertIdAsNumber : true,
      decimalAsNumber : true,
      multipleStatements:true,

    },
    dev: { // dev server db info
      host: process.env.AQTDBIP  ?? '10.232.178.75',
      port: process.env.AQTDBPORT  ||'3306',
      user: process.env.AQTDBUSER || 'aqtusr',
      password: process.env.AQTDBPASS || 'Dawinit1!',
      database: process.env.AQTDBNAME || 'aqtdb',
      connectionLimit: 5,
      dateStrings : true ,
      bigIntAsNumber: true,
      insertIdAsNumber : true,
      decimalAsNumber : true,
      multipleStatements:true,

    },
    test: { // dev server db info
      host: process.env.AQTDBIP  ?? '10.232.218.63',
      port: process.env.AQTDBPORT  ||'3306',
      user: process.env.AQTDBUSER || 'aqtusr',
      password: process.env.AQTDBPASS || 'Dawinit1!',
      database: process.env.AQTDBNAME || 'aqtdb',
      connectionLimit: 5,
      dateStrings : true ,
      bigIntAsNumber: true,
      insertIdAsNumber : true,
      decimalAsNumber : true,
      multipleStatements:true,

    }

  };

let config = configs.local ;
if ( process.env.AQTMODE === 'dev')  {
  config = configs.dev ;
} else if ( process.env.AQTMODE === 'real')  {
  config = configs.real ;
} else if ( process.env.AQTMODE === 'test')  {
  config = configs.test ;
} ;

// console.log( "mode", process.env.AQTMODE );
export default config ;
