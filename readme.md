# Own notes

This extends the the original [readme](./readme_original.md) for deeper understanding and by own testing. The "how to run" question in covered in the [original readme](./readme_original.md).

> emulation example
<div align="center">
    <img src="resources/constellation_example.png" alt="Emulation result" width="80%">
</div>

## config files

> app config

```json
```

> emulation config

```json
```

> topology config

```json
```

## daemon API

The interface models can be found at [./daemon/model/ginmodel](./daemon/model/ginmodel/).

The handlers can be found at [./daemon/pkg/handler/](./daemon/pkg/handler/).

The handlers are registered in [./daemon/pkg/module/master_node_module.go](./daemon/pkg/module/master_node_module.go).

The the API module (if master) is then run as a goroutine. If the daemon is not a master (but servant), it does not run the server. The servant node gets the instances it has to spawn/manage via `etcd`.

> api

- `/api` (largely for the UI)
  - `/api/platform`
    - `GET /api/platform/address/etcd` -> [./daemon/pkg/handler/platform_handler.go:GetEtcdAddressHandler](./daemon/pkg/handler/platform_handler.go#L12)
    - `GET /api/platform/address/influxdb` -> [./daemon/pkg/handler/platform_handler.go:GetInfluxDBAddressHandler](./daemon/pkg/handler/platform_handler.go#L24)
    - `GET /api/platform/address/code_server` -> [./daemon/pkg/handler/platform_handler.go:GetCodeServerAddress](./daemon/pkg/handler/platform_handler.go#L50)
    - `GET /api/platform/status` -> [./daemon/pkg/handler/platform_handler.go:GetPlatformStatus](./daemon/pkg/handler/platform_handler.go#L40)
    - `GET /api/platform/time` -> [./daemon/pkg/handler/platform_handler.go:GetUnixTimestampMillis](./daemon/pkg/handler/platform_handler.go#L78)
  - `/api/emulation`
    - `GET /api/emulation` -> [./daemon/pkg/handler/emulate_handler.go:GetEmulationConfigHandler](./daemon/pkg/handler/emulate_handler.go#L18)
    - `POST /api/emulation/update` -> [./daemon/pkg/handler/emulate_handler.go:ConfigEmulationHandler](./daemon/pkg/handler/emulate_handler.go#L41)
    - `POST /api/emulation/start` -> [./daemon/pkg/handler/emulate_handler.go:StartEmulationHandler](./daemon/pkg/handler/emulate_handler.go#L96)
    - `POST /api/emulation/stop` -> [./daemon/pkg/handler/emulate_handler.go:StopEmulationHandler](./daemon/pkg/handler/emulate_handler.go#L201)
    - `POST /api/emulation/topology` -> [./daemon/pkg/handler/emulate_handler.go:AddTopologyHandler](./daemon/pkg/handler/emulate_handler.go#L297)
    - `POST /api/emulation/reset` -> [./daemon/pkg/handler/emulate_handler.go:ResetStatusHandler](./daemon/pkg/handler/emulate_handler.go#L465)
  - `/api/position`
    - `GET /api/position/:instance_id` -> [./daemon/pkg/handler/position_handler.go:GetInstancePositionHandler](./daemon/pkg/handler/position_handler.go#L14)
  - `/api/node`
    - `GET /api/node` -> [./daemon/pkg/handler/node_handler.go:GetNodeListHandler](./daemon/pkg/handler/node_handler.go#L15)
    - `GET /api/node/:node_id` -> [./daemon/pkg/handler/node_handler.go:GetNodeInfoHandler](./daemon/pkg/handler/node_handler.go#L52)
  - `/api/instance`
    - `GET /api/instance` -> [./daemon/pkg/handler/instance_handler.go:GetInstanceListHandler](./daemon/pkg/handler/instance_handler.go#L101)
    - `GET /api/instance/:node_index/:instance_id` -> [./daemon/pkg/handler/instance_handler.go:GetInstanceInfoHandler](./daemon/pkg/handler/instance_handler.go#L167)
    - `POST /api/instance/start` -> [./daemon/pkg/handler/instance_handler.go:StartInstanceHander](./daemon/pkg/handler/instance_handler.go#L212)
    - `POST /api/instance/stop` -> [./daemon/pkg/handler/instance_handler.go:StopInstanceHandler](./daemon/pkg/handler/instance_handler.go#L242)
    - `POST /api/instance/:instance_id` -> [./daemon/pkg/handler/instance_handler.go:AddInstanceHandler](./daemon/pkg/handler/instance_handler.go#L16)
    - `DELETE /api/instance/:instance_id` -> [./daemon/pkg/handler/instance_handler.go:DelInstanceHandler](./daemon/pkg/handler/instance_handler.go#L43)
  - `/api/link`
    - `GET /api/link` -> [./daemon/pkg/handler/link_handler.go:GetLinkListHandler](./daemon/pkg/handler/link_handler.go#L93)
    - `GET /api/link/:node_index/:link_id` -> [./daemon/pkg/handler/link_handler.go:GetLinkInfoHandler](./daemon/pkg/handler/link_handler.go#L164)
    - `POST /api/link` -> [./daemon/pkg/handler/link_handler.go:AddLinkHandler](./daemon/pkg/handler/link_handler.go#L16)
    - `DELETE /api/link/:link_id` -> [./daemon/pkg/handler/link_handler.go:DelLinkHandler](./daemon/pkg/handler/link_handler.go#L42)
  - `api/link_parameter`
    - `GET api/link_parameter` -> [./daemon/pkg/handler/link_handler.go:GetLinkParameterListHandler](./daemon/pkg/handler/link_handler.go#L204)
    - `GET api/link_parameter/:node_index/:link_id` -> [./daemon/pkg/handler/link_handler.go:GetLinkParameterHandler](./daemon/pkg/handler/link_handler.go#L235)
    - `POST api/link_parameter/:node_index/:link_id` -> [./daemon/pkg/handler/link_handler.go:UpdateLinkParameterHandler](./daemon/pkg/handler/link_handler.go#L265)
  - `api/database`
    - `GET api/database/items` -> [./daemon/pkg/handler/database_handler.go:GetItemsWithPrefixHandler](./daemon/pkg/handler/database_handler.go#L14)
    - `POST api/database/update` -> [./daemon/pkg/handler/database_handler.go:UpdateDatabaseItemHandler](./daemon/pkg/handler/database_handler.go#L46)
    - `POST api/database/delete` -> [./daemon/pkg/handler/database_handler.go:DeleteDatabaseItemHandler](./daemon/pkg/handler/database_handler.go#L76)
  - `api/resource/last` (node is the host, instance emulated device)
    - `GET api/resource/last/node/:node_index` -> [./daemon/pkg/handler/monitor_handler.go:GetNodeResourceDataHandler](./daemon/pkg/handler/monitor_handler.go#L13)
    - `GET api/resource/last/instance/:instance_id` -> [./daemon/pkg/handler/monitor_handler.go:GetInstanceResourceDataHandler](./daemon/pkg/handler/monitor_handler.go#L90)
    - `GET api/resource/last/link/:link_id` -> [./daemon/pkg/handler/monitor_handler.go:GetLinkResourceDataHander](./daemon/pkg/handler/monitor_handler.go#L54)
  - `api/resource/period`
    - `GET api/resource/period/node/:node_index` -> [./daemon/pkg/handler/monitor_handler.go:GetPeriodNodeResourceDataHandler](./daemon/pkg/handler/monitor_handler.go#L125)
    - `GET api/resource/period/instance/:instance_id` -> [./daemon/pkg/handler/monitor_handler.go:GetPeriodInstanceResourceDataHandler](./daemon/pkg/handler/monitor_handler.go#L185)
    - `GET api/resource/period/link/:link_id` -> [./daemon/pkg/handler/monitor_handler.go:GetPeriodLinkResourceDataHander](./daemon/pkg/handler/monitor_handler.go#L219)
  - `api/webshell`
    - `POST api/webshell/instance` -> [./daemon/pkg/handler/webshell_handler.go:StartInstanceWebshellHandler](./daemon/pkg/handler/webshell_handler.go#L15)
    - `POST api/webshell/link` -> [./daemon/pkg/handler/webshell_handler.go:StartLinkWebshellHandler](./daemon/pkg/handler/webshell_handler.go#L87)
  - `api/file`
    - `POST api/file` -> [./daemon/pkg/handler/file_handler.go:UploadFileHandler](./daemon/pkg/handler/file_handler.go#L113)
    - `DELETE api/file` -> [./daemon/pkg/handler/file_handler.go:DeleteFileHandler](./daemon/pkg/handler/file_handler.go#L149)
    - `GET api/file/list` -> [./daemon/pkg/handler/file_handler.go:GetFileListHandler](./daemon/pkg/handler/file_handler.go#L76)
    - `GET api/file/preview` -> [./daemon/pkg/handler/file_handler.go:PreviewFileHandler](./daemon/pkg/handler/file_handler.go#L17)
    - `GET api/file/download/:file_name` -> [./daemon/pkg/handler/file_handler.go:DownloadFileHandler](./daemon/pkg/handler/file_handler.go#L172)

## daemon structure

## inner workings

> at node (master/servant) startup

> emulation config

> topology config

## dependencies

- etcd:
- influxdb:
- codeserver:

## python SDK

## build fixes

Any fix/change done to run the build locally is prefixed using `BUILD FIX:`.

## terms from paper explained

## questions

> How are 2 instances linked when hosted on 2 different nodes?
