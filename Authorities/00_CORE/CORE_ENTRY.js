
/* =========================================================
   XANADU
   CORE ENTRY POINT
   Authority: 00_CORE
   File: CORE_ENTRY.js

   Purpose:
   - Connect Bootstrap to Core Authority.
   - Register Core with the runtime.
   - Start the Core lifecycle.
   - Report initialization failures to the application shell.

   This is the runtime entry point after Bootstrap.
   ========================================================= */

"use strict";

import "./BOOTSTRAP.js";

import CORE_AUTHORITY from "./CORE_AUTHORITY.js";

/* ---------------------------------------------------------
   STARTUP
   --------------------------------------------------------- */

async function startXanadu() {
    const runtime = window.XANADU_RUNTIME;
    const shell = window.XANADU_BOOT;

    try {
        if (!runtime) {
            throw new Error(
                "XANADU_RUNTIME is unavailable."
            );
        }

        if (typeof runtime.registerAuthority !== "function") {
            throw new Error(
                "Runtime authority registration is unavailable."
            );
        }

        if (typeof runtime.start !== "function") {
            throw new Error(
                "Runtime startup function is unavailable."
            );
        }

        /* Register Core Authority. */

        runtime.registerAuthority(
            "core",
            CORE_AUTHORITY,
            {
                requires: []
            }
        );

        console.info(
            "[XANADU] Core Authority registered."
        );

        /* Start the registered authority lifecycle. */

        await runtime.start();

        console.info(
            "[XANADU] Core runtime startup completed."
        );

    } catch (error) {
        console.error(
            "[XANADU] Core entry point failed:",
            error
        );

        if (shell && typeof shell.fail === "function") {
            shell.fail(error);
        }

        throw error;
    }
}

/* ---------------------------------------------------------
   EXECUTE
   --------------------------------------------------------- */

startXanadu();

/* ---------------------------------------------------------
   EXPORT
   --------------------------------------------------------- */

export { startXanadu };

export default startXanadu;
