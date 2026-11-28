# 聚合网关：nginx 按路径分流（/ → 统一前端 SPA，/api、/ppt-api → 各后端）
ARG NGINX_IMAGE=nginx:stable-alpine
FROM ${NGINX_IMAGE}

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
