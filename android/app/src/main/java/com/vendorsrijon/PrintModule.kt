package com.vendorsrijon

import android.app.Activity
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.print.PrintAttributes
import android.print.PrintManager
import android.webkit.WebView
import android.webkit.WebViewClient
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class PrintModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private var activeWebView: WebView? = null

    override fun getName(): String = "RNPrintModule"

    @ReactMethod
    fun printHtml(html: String, jobName: String, promise: Promise) {
        val currentAct: Activity? = reactApplicationContext.currentActivity
        if (currentAct == null) {
            promise.reject("ACTIVITY_NULL", "Current activity is null")
            return
        }

        Handler(Looper.getMainLooper()).post {
            try {
                var isPrinted = false
                val webView = WebView(currentAct)
                activeWebView = webView
                webView.settings.javaScriptEnabled = true
                webView.settings.domStorageEnabled = true
                webView.settings.loadWithOverviewMode = true
                webView.settings.useWideViewPort = true

                webView.webViewClient = object : WebViewClient() {
                    override fun onPageFinished(view: WebView?, url: String?) {
                        super.onPageFinished(view, url)
                        if (isPrinted) return
                        isPrinted = true

                        try {
                            val printManager = currentAct.getSystemService(Context.PRINT_SERVICE) as? PrintManager
                            if (printManager != null) {
                                val printAdapter = webView.createPrintDocumentAdapter(jobName)
                                val printAttributes = PrintAttributes.Builder()
                                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                    .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                                    .build()

                                val printJob = printManager.print(
                                    jobName,
                                    printAdapter,
                                    printAttributes
                                )
                                promise.resolve(printJob.id.toString())
                            } else {
                                promise.reject("PRINT_MANAGER_NULL", "PrintManager service is unavailable")
                            }
                        } catch (e: Exception) {
                            promise.reject("PRINT_ERROR", e.message, e)
                        }
                    }
                }
                webView.loadDataWithBaseURL("https://crmapi.srijontours.com", html, "text/html", "UTF-8", null)
            } catch (e: Exception) {
                promise.reject("PRINT_ERROR", e.message, e)
            }
        }
    }
}
