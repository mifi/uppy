---
"@uppy/core": patch
"@uppy/dashboard": patch
---

When a plugin's `install()` throws, `uppy.use()` now removes the plugin again and undoes what its install did, so the Uppy instance is left as it was and the plugin id can be used again. `removePlugin()` also unregisters a plugin whose `uninstall()` throws. The Dashboard only removes a thumbnail generator it added itself, so a failed Dashboard install no longer removes someone else's plugin with that id.
