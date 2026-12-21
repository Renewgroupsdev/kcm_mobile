# Maestro flows

Install Maestro (https://maestro.mobile.dev), start an Android emulator / iOS simulator with the debug build, then:

    maestro test .maestro/operator_start_end_work.yaml
    maestro test .maestro            # all flows

Selectors use the English UI text (set the app language to English first). The flows are written from the screen specs and have **not been run on a device yet**: expect to tune selectors (button labels, list indexes) on the first run. Camera steps need the emulator's virtual camera.
