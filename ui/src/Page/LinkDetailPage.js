
import { Card, Col, Descriptions, Divider, List, Row, Typography, Badge, Button,Select} from "antd"
import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import ReactECharts from 'echarts-for-react'
import { GetPeriodInstanceResource, GetPeriodLinkResource } from "../Request/metrics"
import { GetInstanceDetail } from "../Request/instance"
import { StartLinkWebshell } from "../Request/webshell"
import { GetLinkInfo, GetLinkParameter } from "../Request/link"

export const LinkDetailPage = () => {
    const linkID = useParams().link_id
    const nodeIndex = useParams().node_index
    const [linkResource,setLinkResource] = useState({})
    const [linkParameter,setLinkParameter] = useState({})
    const [resourcePeriod,setResourcePeriod] = useState("10m")
    const [linkInfo,setLinkInfo] = useState({})
    const [linkDumpUrl,setLinkDumpUrl] = useState("")
    useEffect(()=>{
        GetLinkInfo(nodeIndex,linkID,(response)=>{
            setLinkInfo(response.data.data)
        })
        GetPeriodLinkResource(linkID,resourcePeriod,(response)=>{
            setLinkResource(response.data.data)
        })
        GetLinkParameter(nodeIndex,linkID,(response)=>{
            setLinkParameter(response.data.data)
        })
        setInterval(()=>{
            GetLinkInfo(nodeIndex,linkID,(response)=>{
                setLinkInfo(response.data.data)
            })
            GetPeriodLinkResource(linkID,resourcePeriod,(response)=>{
                setLinkResource(response.data.data)
            })
            GetLinkParameter(nodeIndex,linkID,(response)=>{
                setLinkParameter(response.data.data)
            })
        },1000)
    },[])
    
    const descriptionDetail = [
        {
            key:"link_id",
            label:"Link ID",
            children:linkID,
        },
        {
            key:"link_enable",
            label:"Link Status",
            children:linkInfo.enable?
                <Badge status="success" text="Started" />:
                <Badge status="default" text="Not started" />    
            ,
        },
        {
            key:"link_type",
            label:"Link Type",
            children:linkInfo.type,
        },
        {
            key:"node_index",
            label:"Link Deployment Machine Index",
            children:nodeIndex,
        },
        {
            key:"link_parameter",
            label:"Link Parameters",
            children:<List>
                {Object.keys(linkParameter).map((key)=>{
                    return (
                        <List.Item key={key}>
                            <List.Item.Meta
                                title={key}
                                description={linkParameter[key]}
                            />
                        </List.Item>
                    )
                })}
            </List>,
        },
        {
            key:"link_end_infos",
            label:"Link Endpoint Information",
            children:<List>
                {linkInfo.end_infos?linkInfo.end_infos.map((item,index)=>{
                    return (
                        <List.Item key={index}>
                            <List.Item.Meta
                                title={<Typography.Link href={`/instance/${item.end_node_index}/${item.instance_id}`} target="_blank">{item.instance_id}</Typography.Link>}
                                description={`Node of type ${item.instance_type} deployed on machine ${item.node_index}`}
                            />
                        </List.Item>
                    )
                }):[]}
            </List>,
        },
        {
            key:"link_addr_infos",
            label:"Link Endpoint Address Information",
            children:<List bordered>
                {linkInfo.address_infos?linkInfo.address_infos.map((item,index)=>{
                    return (
                        <List.Item key={index}>
                            {Object.keys(item).map((key)=>{
                                return (
                                    <p key={key}>
                                        {`${key}= ${item[key]}`}
                                    </p>
                                )
                            })}
                        </List.Item>
                    )
                }):[]}
            </List>,
        }
    ]

    const cpuChartOption = {
        title: {
            text: 'Link Throughput(Bps)'
        },
        tooltip: {},
        legend: {
            data:['Data Received','Data Sent']
        },
        xAxis: {
            data: linkResource[linkID]?linkResource[linkID].map((item)=>{
                const time = Date.parse(item.Time)
                return `${new Date(time).getHours()}:${new Date(time).getMinutes()}:${new Date(time).getSeconds()}`
            }):[]
        },
        yAxis: {},
        series: [
            {
                name: 'Data Sent',
                type:'line',
                data: linkResource[linkID]?linkResource[linkID].map((item)=>item.send_bps):[]
            },
            {
                name: 'Data Received',
                type:'line',
                data: linkResource[linkID]?linkResource[linkID].map((item)=>item.recv_bps):[]
            }
        ]
    }

    const memChartOption = {
        title: {
            text: 'Link Packet Statistics'
        },
        tooltip: {},
        legend: {
            data:['Packets Sent','Packets Received','Sent Packets Dropped','Received Packets Dropped','Send Errors','Receive Errors']
        },
        xAxis: {
            data: linkResource[linkID]?linkResource[linkID].map((item)=>{
                const time = Date.parse(item.Time)
                return `${new Date(time).getHours()}:${new Date(time).getMinutes()}:${new Date(time).getSeconds()}`
            }):[]
        },
        yAxis: {},
        series: [
            {
                name: 'Packets Sent',
                type:'line',
                data: linkResource[linkID]?linkResource[linkID].map((item)=>item.send_pps):[]
            },
            {
                name: 'Packets Received',
                type:'line',
                data: linkResource[linkID]?linkResource[linkID].map((item)=>item.recv_pps):[]
            },
            {
                name: 'Sent Packets Dropped',
                type:'line',
                data: linkResource[linkID]?linkResource[linkID].map((item)=>item.send_drop_pps):[]
            },
            {
                name: 'Received Packets Dropped',
                type:'line',
                data: linkResource[linkID]?linkResource[linkID].map((item)=>item.recv_drop_pps):[]
            },
            {
                name: 'Send Errors',
                type:'line',
                data: linkResource[linkID]?linkResource[linkID].map((item)=>item.send_err_pps):[]
            },
            {
                name: 'Receive Errors',
                type:'line',
                data: linkResource[linkID]?linkResource[linkID].map((item)=>item.recv_err_pps):[]
            }
        ]
        
    }

    return (
        <div>
            <Row justify="center">
                <Col>
                    <Typography.Title level={2} >Link Details: {linkID}</Typography.Title>
                </Col>
            </Row>
            <Row justify="center">
                <Card>
                    <Col>
                    <Descriptions style={{width:"90vw"}} bordered items={descriptionDetail} />
                    </Col>
                </Card>
                
            </Row>
            <Divider/>
            <Row justify="center"> <Typography.Title level={4}>Resource Monitoring</Typography.Title> </Row>
            <Row justify="center"> 
            <Select
                defaultValue={resourcePeriod}
                style={{ width: 120 }}
                onChange={(value)=>{
                    setResourcePeriod(value)
                    GetPeriodLinkResource(linkID,resourcePeriod,(response)=>{
                        setLinkResource(response.data.data)
                    })
                }}
                options={[
                    { value: '1m', label: 'Past 1 minute' },
                    { value: '5m', label: 'Past 5 minutes' },
                    { value: '10m', label: 'Past 10 minutes' },
                    { value: '30m', label: 'Past 30 minutes' },
                    { value: '1h', label: 'Past 1 hour' },
                    { value: '3h', label: 'Past 3 hours' },
                    { value: '6h', label: 'Past 6 hours' },
                    { value: '12h', label: 'Past 12 hours' },
                    { value: '24h', label: 'Past 24 hours' },
                ]}
            />
            </Row>
            <Row justify="space-between">
                    <Col style={{marginLeft:"5vw"}}>
                        <Card>
                            <ReactECharts
                                option={cpuChartOption}
                                style={{ height: "40vh",width:"40vw" }}
                            />
                        </Card>
                    </Col>
                    <Col style={{marginRight:"5vw"}}>
                        <Card>
                            <ReactECharts
                                option={memChartOption}
                                style={{ height: "40vh",width:"40vw" }}
                            />
                        </Card>
                    </Col>
                
            </Row>
            <Divider/>
            
            <Row justify="center" >
            <Typography.Title level={4}>Packet Capture Information</Typography.Title>
            </Row>
            <Row justify="center">
            <Button enable={linkDumpUrl===""} onClick={()=>{
                StartLinkWebshell(linkID,nodeIndex,(response)=>{
                    const linkWebshellInfo = response.data.data
                    const webShellUrl = `http://${linkWebshellInfo.addr}:${linkWebshellInfo.port}`
                    setLinkDumpUrl(webShellUrl)
                })
            }}>Start Packet Capture</Button>
            </Row>
            <Card style={{width:"90vw",marginLeft:"5vw",marginRight:"5vw"}}>
            <Row justify="center" ><iframe style={{width:"80vw",height:"720px"}} enable={linkDumpUrl!==""} src={linkDumpUrl===""?"":linkDumpUrl}/></Row>
            </Card>
        </div>
    )
}