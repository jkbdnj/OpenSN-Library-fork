FROM lscr.io/linuxserver/code-server:latest

# BUILD FIX: commented out
# COPY materials/sources.list /etc/apt/sources.list
COPY materials/extensions /config/extensions
USER root
COPY TopoConfigurator /workspace
RUN chmod -R 777 /workspace

ENV SUDO_PASSWORD=opensn
ENV TZ=Asia/Shanghai
ENV PGID=1000
ENV PUID=1000
ENV DEFAULT_WORKSPACE=/workspace

RUN sudo apt update && sudo apt install -y \
    python3 \
    python3-pip \
    # added
    python3-venv \
    git \
    tree 


# BUILD FIX: commented out
# RUN sudo pip3 install -i https://pypi.tuna.tsinghua.edu.cn/simple \
#     ephem \
#     etcd3 \
#     loguru \
#     requests 

# BUILD FIX: usage of a venv
RUN python3 -m venv /opt/.venv && \ 
    /opt/.venv/bin/pip install -i https://pypi.tuna.tsinghua.edu.cn/simple \ 
    ephem \
    etcd3 \
    loguru \
    requests \
    protobuf==3.20.0

# BUILD FIX: putting python utils in the venv on the PATH
ENV PATH="opt/.venv/bin:$PATH"

VOLUME [ "/workspace" ]
