/*
|--------------------------------------------------------------------------
| JavaScript entrypoint for running ace commands
|--------------------------------------------------------------------------
|
| DO NOT MODIFY THIS FILE AS IT WILL BE OVERRIDDEN DURING THE BUILD
| PROCESS.
|
| See docs.adonisjs.com/guides/typescript-build-process#creating-production-build
|
| Since, we cannot run TypeScript source code using "node" directly.
| We need the "ace.js" entrypoint file to make use of the TypeScript
| compiler API and run commands using ts-node under the hood.
|
*/

import { Ignitor, prettyPrintError } from '@adonisjs/core'
import app from './adonisrc.js'

new Ignitor(app.appRoot)
  .tap((app) => {
    app.booting(async () => {
      await import('#start/env')
    })
  })
  .ace()
  .handle(process.argv.slice(2))
  .catch(async (error) => {
    process.exitCode = 1
    await prettyPrintError(error)
  })
