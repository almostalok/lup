import java.io.File;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.MessageDigest;
import java.security.cert.X509Certificate;
import java.util.HexFormat;
import java.util.List;
import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;

class SignAndroid {
    public static void main(String[] args) throws Exception {
        char[] pass = System.getenv("LUUP_STORE_PASSWORD").toCharArray();
        KeyStore store = KeyStore.getInstance(new File(args[0]), pass);
        var cert = (X509Certificate) store.getCertificate("luup");
        var signing = new ApkSigner.SignerConfig.Builder("Luup",
            (PrivateKey) store.getKey("luup", pass), List.of(cert)).build();
        File output = new File(args[2]);
        new ApkSigner.Builder(List.of(signing)).setInputApk(new File(args[1]))
            .setOutputApk(output).setV1SigningEnabled(false).setV2SigningEnabled(true)
            .setV3SigningEnabled(true).setV4SigningEnabled(false)
            .setDebuggableApkPermitted(false).build().sign();
        var result = new ApkVerifier.Builder(output).build().verify();
        if (!result.isVerified() || !result.isVerifiedUsingV2Scheme() ||
            !result.isVerifiedUsingV3Scheme() || !result.getSignerCertificates().equals(List.of(cert)))
            throw new IllegalStateException("APK verification failed: " + result.getErrors());
        System.out.println("Verified Android v2 and v3 signatures. Certificate SHA-256 " +
            HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(cert.getEncoded())));
    }
}
