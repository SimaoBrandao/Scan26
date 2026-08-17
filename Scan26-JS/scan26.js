(function (window) {

    "use strict";

    class Scan26 {

        constructor(options) {

            options = options || {};

            this.baseUrl =
                options.baseUrl ||
                "http://localhost:5000";

            this.token =
                options.token ||
                "";
        }

        /**
         * Verifica se o Scan26 está disponível.
         */
        async isAvailable() {

            try {

                const response =
                    await this._request(
                        "/status",
                        {
                            method: "GET"
                        }
                    );

                return response &&
                       response.success === true;

            }
            catch (error) {

                return false;
            }
        }


        /**
         * Obtém informações do Scan26.
         */
        async status() {

            return await this._request(
                "/status",
                {
                    method: "GET"
                }
            );
        }


        /**
         * Lista os scanners instalados.
         */
        async scanners() {

            const response =
                await this._request(
                    "/scanners",
                    {
                        method: "GET"
                    }
                );

            return response.scanners || [];
        }


        /**
         * Digitaliza um documento.
         *
         * Retorna:
         *
         * {
         *     file: File,
         *     blob: Blob,
         *     fileName: string,
         *     mimeType: string
         * }
         */
        async scan(options) {

            options =
                options || {};


            const request = {

                scannerId:
                    options.scannerId || null,

                format:
                    options.format || "pdf",

                dpi:
                    options.dpi || 300,

                color:
                    options.color !== undefined
                        ? options.color
                        : true,

                duplex:
                    options.duplex !== undefined
                        ? options.duplex
                        : false,

                feeder:
                    options.feeder !== undefined
                        ? options.feeder
                        : false
            };


            const response =
                await this._request(
                    "/scan",
                    {
                        method: "POST",

                        body:
                            JSON.stringify(
                                request
                            )
                    }
                );


            if (
                !response ||
                response.success !== true
            ) {

                throw new Error(
                    response &&
                    response.error
                        ? response.error
                        : "Erro ao digitalizar."
                );
            }


            const blob =
                Scan26._base64ToBlob(
                    response.data,
                    response.mimeType
                );


            const file =
                new File(
                    [
                        blob
                    ],
                    response.fileName,
                    {
                        type:
                            response.mimeType,

                        lastModified:
                            Date.now()
                    }
                );


            return {

                file:
                    file,

                blob:
                    blob,

                fileName:
                    response.fileName,

                mimeType:
                    response.mimeType

            };
        }


        /**
         * Cancela a digitalização.
         */
        async cancel() {

            return await this._request(
                "/cancel",
                {
                    method: "POST",

                    body: "{}"
                }
            );
        }


        /**
         * Faz download do documento
         * digitalizado.
         */
        async download(options) {

            const result =
                await this.scan(
                    options
                );


            const url =
                URL.createObjectURL(
                    result.blob
                );


            const link =
                document.createElement(
                    "a"
                );


            link.href =
                url;

            link.download =
                result.fileName;


            document.body.appendChild(
                link
            );


            link.click();


            link.remove();


            setTimeout(
                function () {

                    URL.revokeObjectURL(
                        url
                    );

                },
                1000
            );


            return result;
        }


        /**
         * Envia o documento digitalizado
         * diretamente para um FormData.
         */
        async scanToFormData(
            formData,
            options,
            fieldName
        ) {

            fieldName =
                fieldName || "file";


            const result =
                await this.scan(
                    options
                );


            formData.append(
                fieldName,
                result.file
            );


            return result;
        }


        /**
         * Método interno para
         * comunicação com o Scan26.
         */
        async _request(
            endpoint,
            options
        ) {

            options =
                options || {};


            const headers =
                Object.assign(
                    {},
                    options.headers || {},
                    {
                        "X-Scan26-Token":
                            this.token
                    }
                );


            /*
             * Só adicionar Content-Type
             * quando existe body.
             */
            if (options.body) {

                headers[
                    "Content-Type"
                ] =
                    "application/json";
            }


            options.headers =
                headers;


            let response;


            try {

                response =
                    await fetch(
                        this.baseUrl +
                        endpoint,
                        options
                    );

            }
            catch (error) {

                throw new Error(
                    "Não foi possível conectar ao Scan26. " +
                    "Verifique se o Scan26 está em execução."
                );
            }


            const text =
                await response.text();


            let data;


            try {

                data =
                    text
                        ? JSON.parse(text)
                        : null;

            }
            catch (error) {

                throw new Error(
                    "O Scan26 devolveu uma resposta inválida."
                );
            }


            if (!response.ok) {

                throw new Error(
                    data &&
                    data.error
                        ? data.error
                        : "Erro HTTP " +
                          response.status
                );
            }


            return data;
        }


        /**
         * Converte Base64 para Blob.
         */
        static _base64ToBlob(
            base64,
            mimeType
        ) {

            const binary =
                window.atob(
                    base64
                );


            const length =
                binary.length;


            const bytes =
                new Uint8Array(
                    length
                );


            for (
                let i = 0;
                i < length;
                i++
            ) {

                bytes[i] =
                    binary.charCodeAt(i);
            }


            return new Blob(
                [
                    bytes
                ],
                {
                    type:
                        mimeType
                }
            );
        }
    }


    /*
     * Disponibilizar globalmente:
     *
     * const scan26 = new Scan26(...)
     */
    window.Scan26 =
        Scan26;


})(window);