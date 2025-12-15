# 生成命令
keytool -genkey -alias charge-up -keyalg RSA -keysize 2048 -validity 36500 -keystore charge-up.keystore

# 安卓签名证书信息

## 证书文件
- **文件名**: `charge-up.keystore`
- **位置**: `./android-cert/`

## 证书信息
- **别名 (Alias)**: `charge-up`
- **密钥库密码 (Store Password)**: `chargeup2025`
- **密钥密码 (Key Password)**: `chargeup2025`
- **密钥算法**: RSA 2048位
- **有效期**: 100年（36500天）
- **格式**: PKCS12

## 使用方法

### 在 HBuilderX 中使用：
1. 打开项目
2. 发行 → 原生App-云打包
3. 选择 Android
4. 勾选"使用自有证书"
5. 填写以下信息：
   - 证书文件：选择 `charge-up.keystore`
   - 证书别名：`charge-up`
   - 证书私钥密码：`chargeup2025`
   - 证书密码：`chargeup2025`

### 本地打包使用：
```bash
jarsigner -verbose -keystore charge-up.keystore \
  -signedjar signed-app.apk \
  unsigned-app.apk \
  good-habit
```

## 注意事项
⚠️ **重要：请妥善保管此证书文件和密码！**
- 用于应用签名的证书必须一致，否则无法更新应用
- 证书丢失将导致无法发布应用更新
- 建议备份到安全的地方

## 证书查看
查看证书详细信息：
```bash
keytool -list -v -keystore charge-up.keystore -storepass chargeup2025
```

## 证书指纹
可以使用以下命令查看证书的 MD5 和 SHA1 指纹（用于第三方平台配置）：
```bash
keytool -list -v -keystore charge-up.keystore -storepass chargeup2025 | grep -E "MD5|SHA1|SHA256"
```
