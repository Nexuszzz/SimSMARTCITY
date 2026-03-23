# Scene Logic

## Core concept

The scene is no longer a multi-asset city assembly. It is now a curated single-asset experience built around one compact low-poly city diorama.

That city model acts as the physical world. Smart-city meaning is added through:

- hotspot markers
- status colors
- WSN connection lines
- camera choreography
- dashboard telemetry
- local alarm simulation

## Visual structure

- the city model is centered and scaled to a consistent hero size
- a holographic platform and grid create the command-center atmosphere
- IoT nodes are represented as clickable hotspot beacons above meaningful city areas
- thin network arcs visualize device-to-gateway relationships

## Smart city storytelling zones

- `command-core`
- `residential-ring`
- `mobility-corridor`
- `civic-plaza`
- `green-edge`
- `industrial-edge`

Each zone is only a narrative layer on top of the same city model.

## Interaction model

- click a hotspot to open detail mode
- detail mode focuses the camera on the selected node
- alarm mode highlights warning/alarm nodes and reframes the scene
- roaming mode moves across pre-authored cinematic angles

## Performance strategy

- only one GLB is loaded
- no backend or realtime transport
- no extra 3D prop packs
- no heavy post-processing chain
- lighting, fog, and overlays are kept lightweight and browser-safe
