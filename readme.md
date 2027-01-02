# Own notes

This extends the [original readme](./readme_original.md) for deeper understanding and by own testing. The "how to run" question is covered in the [original readme](./readme_original.md).

> emulation example 6(planes)x11(satellites)
<div align="center">
    <img src="resources/constellation_example.png" alt="Emulation result" width="80%">
</div>

## config files

> app config for NodeDaemon ([ref](./readme_original.md?plain=1#L110-L136))

```jsonc
{
  "app": { // configuration related to NodeDaemon startup
    "is_servant": false, // whether to start as a slave node, set to false to start as a master node
    "master_address": "172.16.208.128", // IP address of the master node, effective only for slave nodes for interaction with the master node
    "listen_port": 8080, // HTTP service listening port, effective only for the master node
    "enable_monitor": true, // whether to enable load monitoring service for the simulation environment, recommended to enable, otherwise there will be many annoying warnings in the logs
    "interface_name": "ens160", // name of the main network card, the first IPv4 address of this network card will be used as the machine address, the master_address of slave nodes will be the machine address of the master node
    "debug": false, // whether to enable debug mode (outputs debug logs)
    "instance_capacity": 400, // capacity of container nodes on a single machine, the number of containers deployed on a single machine does not exceed this number
    "monitor_interval": 1, // load monitoring sampling interval, in seconds
    "parallel_num": 64 // degree of parallelism, the maximum number of container start/stop tasks executed simultaneously is parallel_num, the maximum number of link change tasks executed simultaneously is 4 * parallel_num 
  },
  "dependency": { // configuration related to dependency services, keep default if unsure
    "etcd_port": 2379,
    "influxdb_port": 8086,
    "influxdb_token": "1145141919810",
    "influxdb_org": "satellite_emulator",
    "influxdb_bucket": "monitor",
    "code_server_port": 8079,
    "docker_host_path": "/var/run/docker.sock"
  }
}
```

> emulation config ([code source](./daemon/model/ginmodel/emulation_config_model.go), [official docker docs for resource limits](https://docs.docker.com/engine/containers/resource_constraints/))

```jsonc
{
  "<instance_type>": { // name of an instance type used in the emulation
    "image": "<docker_image>", // image reference
    "container_envs": { // list of container env variables
      "<env_variable>": "<value>"
    },
    "resource_limit": { // container resource limits 
      "nano_cpu": "<value>", // used to compute the CPUQuota = ((nano_cpu / 1e9) * CPUPeriod) + 1 (computes microseconds per period, the period is internally set to 5000 microseconds)
      "memory_byte": "<value>" // cap on memory in bytes
    }
  },
  // ...
}
```

> topology config ([code source](./daemon/model/ginmodel/emulation_config_model.go))

For the TLE (two/three-line element set) a good info source: [https://en.wikipedia.org/wiki/Two-line_element_set#Format](https://en.wikipedia.org/wiki/Two-line_element_set#Format).

```jsonc
{
  "instances": [
    {
      "type": "<instance_type>", // type defined in the emulation config
      "extra": { 
        "TLE_0": "<satellite_name>", // satellite name
        "TLE_1": "<tle_line_1>",
        "TLE_2": "<tle_line_2>",
        "Area": "<ospf_area>", // ospf area
        "OrbitIndex": "<orbit_index>", // what orbit the satellite is in
        "SatelliteIndex": "<satellite_index>", // id of a satellite within and orbit
        "longitude": "<longitude>", // e.g, for aground station
        "latitude": "<latitude>", // e.g, for aground station
        "altitude": "<altitude>" // e.g, for aground station
      },
      "device_need": [ // network cards (meant for real hardware)
        {
          "<device_name>": {
            "dev_name": "<device_name>",
            "num_need": "<count>",
            "is_multiplex": "<bool>" // bool
          }
        }
      ]
    },
    // ...
  ],
  "links": [
    {
      "end_indexes": ["<int>", "<int>"], // link between 2 instances (positions in the instances list)
      "type": "<type>", // "vlink" and "fplink" supported
      "init_parameter": { // for both types same params, defaults settings in virtual_link.go and fix_physical_link.go
        "connect": "<int>", // 0/1
        "delay": "<delay_value>",
        "loss": "<loss_value>",
        "bandwidth": "<bandwidth_value>"
      },
      "address_infos": [ // IP per link end, only IPV4 tag read by the satellite router (actively done by the python topology configurator)
        {},
        {}
      ],
      "extra": {} // not used
    },
    // ...
  ]
}

```

## daemon (master node)

### api

The interface models can be found at [./daemon/model/ginmodel](./daemon/model/ginmodel/).

The handlers can be found at [./daemon/pkg/handler/](./daemon/pkg/handler/).

The handlers are registered in [./daemon/pkg/module/master_node_module.go](./daemon/pkg/module/master_node_module.go).

The API module (if master) is then run as a goroutine. If the daemon is not a master (but servant), it does not run the server. The servant node gets the instances it has to spawn/manage via `etcd`.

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
    - `GET /api/node/:node_index` -> [./daemon/pkg/handler/node_handler.go:GetNodeInfoHandler](./daemon/pkg/handler/node_handler.go#L52)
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

### structure

- [daemon](./daemon/)
  - [/config](./daemon/config/): app config utils
  - [/data](./daemon/data/): instance pid utils
  - [/model](./daemon/model/): models (e.g., for the API, internal models)
  - [/pkg](./daemon/pkg)
    - [/arranger](./daemon/pkg/arranger/): reads available nodes and assigns instances to nodes
    - [/handler](./daemon/pkg/handler/): API handlers (e.g., influxDB, nodes, instances)
    - [/initializer](./daemon/pkg/initializer/): gets connection setting (IP, MAC), connects to etcd, Docker, influxDB (servant asks master for this info), looks up its ID from etcd, collects node's data (e.g., free instances) and writes it to etcd
    - [/link](./daemon/pkg/link/)
      - [fix_physical_link.go](./daemon/pkg/link/fix_physical_link.go): utilities for adding physical device
      - [link_parser.go](./daemon/pkg/link/link_parser.go): utility for link parsing
      - [multiplex_physical_link.go](./daemon/pkg/link/multiplex_physical_link.go): not implemented
      - [virtual_link.go](./daemon/pkg/link/virtual_link.go): virtual link (veth, vxlan) utils (creation, teardown)
    - [/module](./daemon/pkg/module/) (modules run as goroutines spawned in [main.go](./daemon/main.go))
      - [config_write_module.go](./daemon/pkg/module/config_write_module.go): instance config watcher that observes `instance_config/node_%d` then writes to mounted directory `share/topo/<instance_id>`
      - [instance_module.go](./daemon/pkg/module/instance_module.go): instance utils (e.g., container creation or teardown) by observing the `/node_%d/instances` key in etcd
      - [link_module.go](./daemon/pkg/module/link_module.go): creates/tears down links by observing the `/node_%d/links` in etcd
      - [link_parameter_module.go](./daemon/pkg/module/link_parameter_module.go): modifies link parameters by observing the `/node_%d/link_parameter` and then reads the `/node_%d/links/<link_id>` and applies parameter change (connect, bandwidth, loss, delay)
      - [master_node_module.go](./daemon/pkg/module/master_node_module.go): the API when master
      - [module_manager.go](./daemon/pkg/module/module_manager.go): base struct for all modules
      - [monitor_module.go](./daemon/pkg/module/monitor_module.go): uploads node (CPU usage, memory usage, memory swap)/instances (CPU usage, memory usage, memory swap) performance data and link data (send/receive and send/receive drop/error bytes/packets per second) to influxDB
      - [webshell_module.go](./daemon/pkg/module/webshell_module.go): starts/updates webshell (gotty) by observing `/node_%d/webshell_request` then manipulating the `/node_%d/webshell_info/<webshell_id>` key (master writes request, the host reads request then spawns/deletes it and writes info)
    - [/synchronizer](./daemon/pkg/synchronizer/)
      - [emulation_config.go](./daemon/pkg/synchronizer/emulation_config.go): utils to get/update emulation info from etcd
      - [instance.go](./daemon/pkg/synchronizer/instance.go): utils to get/add/update instance info, get list of instances, remove instance from etcd
      - [link.go](./daemon/pkg/synchronizer/link.go): utils to get/add/update link info, get link list, update link parameters from etcd
      - [metrics.go](./daemon/pkg/synchronizer/metrics.go): node/instance/link data retrieval from influxDB
      - [node.go](./daemon/pkg/synchronizer/node.go): utils to add/get/delete/update node and get node list from etcd
      - [position.go](./daemon/pkg/synchronizer/position.go): utils to get positions of single/all instances
      - [webshell.go](./daemon/pkg/synchronizer/webshell.go): webshell utils (add/update/delete webshell request/info)
  - [/scripts](./daemon/scripts/)
    - [start_depend_service.sh](./daemon/scripts/start_depend_service.sh): script for running the dependencies (etcd, influxdb, codeserver)
    - [kernel_setting.sh](./daemon/scripts/kernel_setting.sh): sets up inotify watcher limits, IPv4/6 neighbor tables, iptables
    - [delete_link_prefix.sh](./daemon/scripts/delete_link_prefix.sh): link cleanup
  - [/share](./daemon/share/): shareables between packages
  - [/utils](./daemon/utils/): different utils
  - [main.go](./daemon/main.go): runs the daemon

### inner workings

> general workings

> at node (master/servant) startup

> emulation config

> topology config

## daemon (satellite/ground station)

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
